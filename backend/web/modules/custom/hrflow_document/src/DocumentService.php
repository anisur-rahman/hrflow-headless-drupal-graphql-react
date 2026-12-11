<?php

declare(strict_types=1);

namespace Drupal\hrflow_document;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\file\FileInterface;
use Drupal\file\FileUsage\FileUsageInterface;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_document\Entity\HrDocument;

/**
 * Document lifecycle: create, new version, access checks for files.
 */
class DocumentService {

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly AccountProxyInterface $currentUser,
    private readonly FileUsageInterface $fileUsage,
    private readonly AuditLogger $auditLogger,
    private readonly TimeInterface $time,
  ) {}

  /**
   * Creates a document from a previously uploaded file.
   */
  public function create(array $values): HrDocument {
    $this->assertManager();
    $file = $this->loadOwnUpload((int) ($values['file'] ?? 0));
    /** @var \Drupal\hrflow_document\Entity\HrDocument $document */
    $document = $this->entityTypeManager->getStorage('hr_document')->create([
      'title' => $values['title'] ?? '',
      'description' => $values['description'] ?? NULL,
      'category' => $values['category'] ?? 'other',
      'access_level' => $values['access_level'] ?? 'hr_only',
      'employee' => $values['employee'] ?? NULL,
      'file' => $file->id(),
      'version' => 1,
      'uid' => $this->currentUser->id(),
    ]);
    $document->setRevisionLogMessage('Initial version');
    $document->setRevisionUserId((int) $this->currentUser->id());
    ValidationException::assertValid($document->validate());
    $document->save();
    $this->fileUsage->add($file, 'hrflow_document', 'hr_document', $document->id());
    $this->auditLogger->log('document.created', $document, 'Created document ' . $document->label());
    return $document;
  }

  /**
   * Updates metadata and optionally uploads a new version.
   */
  public function update(HrDocument $document, array $values, string $log = ''): HrDocument {
    $this->assertManager();
    foreach (['title', 'description', 'access_level'] as $field) {
      if (array_key_exists($field, $values)) {
        $document->set($field, $values[$field]);
      }
    }
    $newFile = NULL;
    if (!empty($values['file'])) {
      $newFile = $this->loadOwnUpload((int) $values['file']);
      $document->set('file', $newFile->id());
      $document->set('version', (int) $document->get('version')->value + 1);
    }
    $document->setNewRevision(TRUE);
    $document->setRevisionLogMessage($log ?: ($newFile ? 'New file version' : 'Metadata updated'));
    $document->setRevisionUserId((int) $this->currentUser->id());
    $document->setRevisionCreationTime($this->time->getRequestTime());
    ValidationException::assertValid($document->validate());
    $document->save();
    if ($newFile) {
      $this->fileUsage->add($newFile, 'hrflow_document', 'hr_document', $document->id());
    }
    $this->auditLogger->log('document.updated', $document, 'Updated document ' . $document->label());
    return $document;
  }

  /**
   * Revisions of a document, newest first.
   *
   * @return \Drupal\hrflow_document\Entity\HrDocument[]
   *   Revisions.
   */
  public function versions(HrDocument $document): array {
    /** @var \Drupal\Core\Entity\RevisionableStorageInterface $storage */
    $storage = $this->entityTypeManager->getStorage('hr_document');
    $ids = $storage->getQuery()
      ->allRevisions()
      ->accessCheck(FALSE)
      ->condition('id', $document->id())
      ->sort('revision_id', 'DESC')
      ->execute();
    /** @var \Drupal\hrflow_document\Entity\HrDocument[] $revisions */
    $revisions = $storage->loadMultipleRevisions(array_keys($ids));
    return array_values($revisions);
  }

  /**
   * Whether an account may download a raw uploaded file.
   *
   * Allowed for: the uploader, HR roles responsible for the context the file
   * is used in, and anyone who may view a document/application using it.
   */
  public function canDownloadFile(FileInterface $file, AccountInterface $account): bool {
    if ((int) $file->getOwnerId() === (int) $account->id() || $account->hasPermission('manage documents')) {
      return TRUE;
    }
    foreach ($this->fileUsage->listUsage($file) as $types) {
      foreach ($types as $type => $ids) {
        if (!$this->entityTypeManager->hasDefinition($type)) {
          continue;
        }
        foreach ($this->entityTypeManager->getStorage($type)->loadMultiple(array_keys($ids)) as $entity) {
          if ($entity->access('view', $account)) {
            return TRUE;
          }
        }
      }
    }
    return FALSE;
  }

  /**
   * Loads an upload owned by the current user.
   */
  private function loadOwnUpload(int $fid): FileInterface {
    /** @var \Drupal\file\FileInterface|null $file */
    $file = $fid ? $this->entityTypeManager->getStorage('file')->load($fid) : NULL;
    if (!$file || (int) $file->getOwnerId() !== (int) $this->currentUser->id() || !str_starts_with($file->getFileUri(), 'private://')) {
      throw new ValidationException(['fileId' => 'Upload the file first.']);
    }
    return $file;
  }

  /**
   * Throws unless the user manages documents.
   */
  private function assertManager(): void {
    if (!$this->currentUser->hasPermission('manage documents')) {
      throw HrflowException::forbidden();
    }
  }

}
