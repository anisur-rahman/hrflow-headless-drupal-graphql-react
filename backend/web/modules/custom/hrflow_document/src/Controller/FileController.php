<?php

declare(strict_types=1);

namespace Drupal\hrflow_document\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\DependencyInjection\AutowireTrait;
use Drupal\hrflow_core\AuditLogger;
use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\hrflow_document\DocumentService;
use Drupal\hrflow_document\FileUploadService;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Secure upload and download endpoints.
 *
 * Files live under private:// and are only streamed after an explicit
 * access check; no public URL ever exists for them.
 */
final class FileController extends ControllerBase {

  use AutowireTrait;

  public function __construct(
    private readonly FileUploadService $uploadService,
    private readonly DocumentService $documentService,
    private readonly AuditLogger $auditLogger,
  ) {}

  /**
   * POST /api/files (multipart, field "file").
   */
  public function upload(Request $request): JsonResponse {
    try {
      $file = $this->uploadService->store($request->files->get('file'));
      return new JsonResponse([
        'id' => (string) $file->id(),
        'name' => $file->getFilename(),
        'size' => (int) $file->getSize(),
        'mimeType' => $file->getMimeType(),
      ], 201);
    }
    catch (ValidationException $e) {
      return new JsonResponse(['error' => $e->getMessage(), 'fieldErrors' => $e->getFieldErrors()], 422);
    }
    catch (HrflowException $e) {
      return new JsonResponse(['error' => $e->getMessage()], 400);
    }
  }

  /**
   * GET /api/files/{fid}/download.
   */
  public function downloadFile(int $fid): BinaryFileResponse {
    /** @var \Drupal\file\FileInterface|null $file */
    $file = $this->entityTypeManager()->getStorage('file')->load($fid);
    // Respond 404 (not 403) so file ids cannot be probed.
    if (!$file || !$this->documentService->canDownloadFile($file, $this->currentUser())) {
      throw new NotFoundHttpException();
    }
    return $this->stream($file->getFileUri(), $file->getFilename(), $file->getMimeType());
  }

  /**
   * GET /api/documents/{id}/download?revision=N.
   */
  public function downloadDocument(int $id, Request $request): BinaryFileResponse {
    /** @var \Drupal\Core\Entity\RevisionableStorageInterface $storage */
    $storage = $this->entityTypeManager()->getStorage('hr_document');
    $document = $storage->load($id);
    if (!$document || !$document->access('view')) {
      throw new NotFoundHttpException();
    }
    $revisionId = (int) $request->query->get('revision', 0);
    if ($revisionId) {
      $revision = $storage->loadRevision($revisionId);
      if (!$revision || (int) $revision->id() !== $id) {
        throw new NotFoundHttpException();
      }
      $document = $revision;
    }
    $file = $document->get('file')->entity;
    if (!$file) {
      throw new NotFoundHttpException();
    }
    $this->auditLogger->log('document.downloaded', $document, 'Downloaded ' . $document->label());
    return $this->stream($file->getFileUri(), $file->getFilename(), $file->getMimeType());
  }

  /**
   * Streams a private file as an attachment.
   */
  private function stream(string $uri, string $filename, string $mime): BinaryFileResponse {
    if (!file_exists($uri)) {
      throw new NotFoundHttpException();
    }
    $response = new BinaryFileResponse($uri, 200, [
      'Content-Type' => $mime,
      'Cache-Control' => 'private, no-store',
      'X-Content-Type-Options' => 'nosniff',
    ], FALSE);
    $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT, $filename);
    return $response;
  }

}
