<?php

declare(strict_types=1);

namespace Drupal\hrflow_graphql\Resolver;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_document\DocumentService;
use Drupal\hrflow_document\Entity\HrDocument;
use Drupal\hrflow_employee\HrAccess;
use Drupal\hrflow_graphql\ResolveContext;

/**
 * HR documents.
 */
final class DocumentResolver extends ResolverBase {

  public function __construct(
    EntityTypeManagerInterface $entityTypeManager,
    HrAccess $hrAccess,
    private readonly DocumentService $documentService,
  ) {
    parent::__construct($entityTypeManager, $hrAccess);
  }

  /**
   * {@inheritdoc}
   */
  public function resolvers(): array {
    return [
      'Query' => [
        'documents' => $this->documents(...),
        'document' => fn($s, array $a, ResolveContext $c) => $this->loadAccessible('hr_document', $a['id'], $c, 'Document'),
      ],
      'Mutation' => [
        'createDocument' => fn($s, array $a) => $this->documentService->create(self::mapInput($a['input'], [
          'title' => 'title',
          'description' => 'description',
          'category' => 'category',
          'accessLevel' => 'access_level',
          'employeeId' => 'employee',
          'fileId' => 'file',
        ], ['category', 'accessLevel'])),
        'updateDocument' => fn($s, array $a, ResolveContext $c) => $this->documentService->update(
          $this->loadAccessible('hr_document', $a['id'], $c, 'Document', 'update'),
          self::mapInput($a['input'], [
            'title' => 'title',
            'description' => 'description',
            'accessLevel' => 'access_level',
            'fileId' => 'file',
          ], ['accessLevel']),
          (string) ($a['input']['log'] ?? ''),
        ),
      ],
      'HrDocument' => [
        'version' => fn(HrDocument $d) => (int) $d->get('version')->value,
        'fileName' => fn(HrDocument $d) => $d->get('file')->entity?->getFilename() ?? '',
        'fileSize' => fn(HrDocument $d) => (int) ($d->get('file')->entity?->getSize() ?? 0),
        'mimeType' => fn(HrDocument $d) => $d->get('file')->entity?->getMimeType() ?? 'application/octet-stream',
        'downloadUrl' => fn(HrDocument $d) => '/api/documents/' . $d->id() . '/download',
        'updatedAt' => fn(HrDocument $d) => self::iso($d->get('changed')->value),
        'versions' => fn(HrDocument $d) => array_map(fn(HrDocument $r) => [
          'revisionId' => (string) $r->getRevisionId(),
          'version' => (int) $r->get('version')->value,
          'fileName' => $r->get('file')->entity?->getFilename() ?? '',
          'createdAt' => self::iso($r->getRevisionCreationTime() ?: $r->get('changed')->value),
          'author' => $r->getRevisionUser()?->getDisplayName(),
          'log' => $r->getRevisionLogMessage(),
          'downloadUrl' => '/api/documents/' . $d->id() . '/download?revision=' . $r->getRevisionId(),
        ], $this->documentService->versions($d)),
      ],
    ];
  }

  /**
   * Query.documents with access rules applied as query conditions.
   *
   * Expressing the rules in SQL keeps totals and pagination correct.
   */
  private function documents($source, array $args, ResolveContext $context): array {
    $filter = $args['filter'] ?? [];
    $query = $this->query('hr_document')->sort('changed', 'DESC')->sort('id', 'DESC');
    if (!$context->account->hasPermission('manage documents')) {
      $me = $this->hrAccess->employeeIdFor($context->account) ?? 0;
      $reports = $me ? $this->hrAccess->reportIds($me) : [];
      $companyLevels = ['all_employees'];
      if ($reports) {
        $companyLevels[] = 'managers';
      }
      $or = $query->orConditionGroup()
        ->condition($query->andConditionGroup()->notExists('employee')->condition('access_level', $companyLevels, 'IN'))
        ->condition($query->andConditionGroup()->condition('employee', $me)->condition('access_level', 'hr_only', '<>'));
      if ($reports) {
        $or->condition($query->andConditionGroup()->condition('employee', $reports, 'IN')->condition('access_level', 'managers'));
      }
      $query->condition($or);
    }
    if (!empty($filter['search'])) {
      $query->condition('title', trim($filter['search']), 'CONTAINS');
    }
    if (!empty($filter['category'])) {
      $query->condition('category', self::enumIn($filter['category']));
    }
    if (!empty($filter['employeeId'])) {
      $query->condition('employee', $filter['employeeId']);
    }
    return $this->page('hr_document', $query, $args);
  }

}
