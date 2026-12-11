<?php

declare(strict_types=1);

namespace Drupal\hrflow_document;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\Session\AccountProxyInterface;
use Drupal\file\FileInterface;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\ValidationException;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Validates and stores uploads in private storage.
 */
class FileUploadService {

  public const MAX_BYTES = 10 * 1024 * 1024;

  /**
   * Allowed extensions and their acceptable sniffed MIME types.
   */
  public const ALLOWED = [
    'pdf' => ['application/pdf'],
    'png' => ['image/png'],
    'jpg' => ['image/jpeg'],
    'jpeg' => ['image/jpeg'],
    'docx' => [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'application/octet-stream',
    ],
    'txt' => ['text/plain'],
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly FileSystemInterface $fileSystem,
    private readonly AccountProxyInterface $currentUser,
    private readonly AuditLogger $auditLogger,
  ) {}

  /**
   * Validates an uploaded file and stores it as a temporary private file.
   *
   * The file becomes permanent once an entity records usage of it.
   */
  public function store(?UploadedFile $upload): FileInterface {
    if (!$upload || !$upload->isValid()) {
      throw new ValidationException(['file' => 'No file was uploaded or the upload failed.']);
    }
    if ($upload->getSize() > self::MAX_BYTES) {
      throw new ValidationException(['file' => 'Files must be 10 MB or smaller.']);
    }
    $extension = strtolower(pathinfo($upload->getClientOriginalName(), PATHINFO_EXTENSION));
    if (!isset(self::ALLOWED[$extension])) {
      throw new ValidationException(['file' => 'Allowed file types: ' . implode(', ', array_keys(self::ALLOWED)) . '.']);
    }
    // Sniff the real content type instead of trusting the client.
    $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($upload->getPathname()) ?: 'application/octet-stream';
    if (!in_array($mime, self::ALLOWED[$extension], TRUE)) {
      throw new ValidationException(['file' => 'The file content does not match its extension.']);
    }
    $safeName = preg_replace('/[^A-Za-z0-9._-]+/', '-', pathinfo($upload->getClientOriginalName(), PATHINFO_FILENAME));
    $safeName = trim(mb_substr($safeName, 0, 80), '-.') ?: 'file';
    $directory = 'private://hrflow/' . date('Y-m');
    $this->fileSystem->prepareDirectory($directory, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $destination = $this->fileSystem->getDestinationFilename($directory . '/' . $safeName . '.' . $extension, FileExists::Rename);
    $uri = $this->fileSystem->move($upload->getPathname(), $destination, FileExists::Rename);

    /** @var \Drupal\file\FileInterface $file */
    $file = $this->entityTypeManager->getStorage('file')->create([
      'uri' => $uri,
      'filename' => $safeName . '.' . $extension,
      'filemime' => $extension === 'docx' ? self::ALLOWED['docx'][0] : $mime,
      'uid' => $this->currentUser->id(),
      'status' => 0,
    ]);
    $file->save();
    $this->auditLogger->log('file.uploaded', $file, 'Uploaded ' . $file->getFilename());
    return $file;
  }

}
