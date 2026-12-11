<?php

declare(strict_types=1);

namespace Drupal\hrflow_onboarding;

use Drupal\Core\Entity\EntityTypeManagerInterface;

/**
 * Server-side validation for each onboarding wizard step.
 *
 * Mirrors the Zod schemas in the React app. The client validation is a
 * convenience; this class is the authority.
 */
class OnboardingValidator {

  public const RELATIONSHIPS = ['spouse', 'partner', 'child', 'other'];
  public const LAPTOPS = ['macbook_pro', 'windows', 'linux'];

  public function __construct(private readonly EntityTypeManagerInterface $entityTypeManager) {}

  /**
   * Validates a step's data.
   *
   * @return array<string, string>
   *   Errors keyed by "field" or "list.index.field".
   */
  public function validateStep(int $step, array $data, array $all = []): array {
    $e = [];
    switch ($step) {
      case 1:
        $this->required($data, ['firstName', 'lastName', 'dateOfBirth', 'maritalStatus'], $e);
        $this->date($data, 'dateOfBirth', $e);
        if (empty($e['dateOfBirth']) && !empty($data['dateOfBirth']) && $data['dateOfBirth'] > date('Y-m-d', strtotime('-16 years'))) {
          $e['dateOfBirth'] = 'Employees must be at least 16 years old.';
        }
        $this->oneOf($data, 'maritalStatus', ['single', 'married', 'domestic_partnership', 'divorced', 'widowed'], $e);
        break;

      case 2:
        $this->required($data, [
          'email',
          'phone',
          'addressLine1',
          'city',
          'state',
          'postalCode',
          'country',
          'emergencyContactName',
          'emergencyContactPhone',
        ], $e);
        if (!empty($data['email']) && !filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
          $e['email'] = 'Enter a valid email address.';
        }
        foreach (['phone', 'emergencyContactPhone'] as $phone) {
          if (!empty($data[$phone]) && !preg_match('/^[0-9 +().-]{7,20}$/', (string) $data[$phone])) {
            $e[$phone] = 'Enter a valid phone number.';
          }
        }
        if (!empty($data['country']) && $data['country'] === 'US' && !empty($data['postalCode']) && !preg_match('/^\d{5}(-\d{4})?$/', (string) $data['postalCode'])) {
          $e['postalCode'] = 'Enter a valid US ZIP code.';
        }
        break;

      case 3:
        $this->required($data, ['departmentId', 'positionId', 'startDate', 'employmentType', 'workArrangement'], $e);
        $this->date($data, 'startDate', $e);
        $this->oneOf($data, 'employmentType', ['full_time', 'part_time', 'contractor', 'intern'], $e);
        $this->oneOf($data, 'workArrangement', ['onsite', 'hybrid', 'remote'], $e);
        if (in_array($data['workArrangement'] ?? '', ['onsite', 'hybrid'], TRUE) && empty($data['locationId'])) {
          $e['locationId'] = 'Choose an office location for on-site or hybrid work.';
        }
        if (!empty($data['positionId']) && !empty($data['departmentId'])) {
          $position = $this->entityTypeManager->getStorage('hr_position')->load($data['positionId']);
          if (!$position || (string) $position->get('department')->target_id !== (string) $data['departmentId']) {
            $e['positionId'] = 'Choose a position that belongs to the selected department.';
          }
        }
        break;

      case 4:
        $education = $data['education'] ?? [];
        if (!is_array($education) || count($education) < 1) {
          $e['education'] = 'Add at least one education entry.';
        }
        foreach (is_array($education) ? $education : [] as $i => $row) {
          foreach (['institution', 'degree'] as $f) {
            if (empty($row[$f])) {
              $e["education.$i.$f"] = 'Required.';
            }
          }
          if (!empty($row['graduationYear']) && ((int) $row['graduationYear'] < 1950 || (int) $row['graduationYear'] > (int) date('Y') + 6)) {
            $e["education.$i.graduationYear"] = 'Enter a realistic year.';
          }
        }
        foreach ((array) ($data['employment'] ?? []) as $i => $row) {
          foreach (['employer', 'title', 'startDate'] as $f) {
            if (empty($row[$f])) {
              $e["employment.$i.$f"] = 'Required.';
            }
          }
          if (!empty($row['endDate']) && !empty($row['startDate']) && $row['endDate'] < $row['startDate']) {
            $e["employment.$i.endDate"] = 'End date must be after start date.';
          }
        }
        break;

      case 5:
        if (!isset($data['hasDependents']) || !is_bool($data['hasDependents'])) {
          $e['hasDependents'] = 'Please answer this question.';
        }
        if (!empty($data['hasDependents'])) {
          $dependents = (array) ($data['dependents'] ?? []);
          if (!$dependents) {
            $e['dependents'] = 'Add at least one dependent.';
          }
          foreach ($dependents as $i => $row) {
            if (empty($row['name'])) {
              $e["dependents.$i.name"] = 'Required.';
            }
            if (!in_array($row['relationship'] ?? '', self::RELATIONSHIPS, TRUE)) {
              $e["dependents.$i.relationship"] = 'Choose a relationship.';
            }
            if (empty($row['dateOfBirth'])) {
              $e["dependents.$i.dateOfBirth"] = 'Required.';
            }
          }
        }
        break;

      case 6:
        if (empty($data['waiveMedical']) && empty($data['medicalPlanId'])) {
          $e['medicalPlanId'] = 'Choose a medical plan or waive coverage.';
        }
        $pct = $data['retirementContributionPct'] ?? 0;
        if (!is_numeric($pct) || $pct < 0 || $pct > 15) {
          $e['retirementContributionPct'] = 'Contribution must be between 0 and 15%.';
        }
        foreach (['medicalPlanId', 'dentalPlanId', 'visionPlanId'] as $field) {
          if (!empty($data[$field]) && !$this->entityTypeManager->getStorage('hr_benefit_plan')->load($data[$field])) {
            $e[$field] = 'Unknown plan.';
          }
        }
        break;

      case 7:
        $this->oneOf($data, 'laptop', self::LAPTOPS, $e);
        if (!empty($data['needsAccessibilityEquipment']) && empty($data['accessibilityDetails'])) {
          $e['accessibilityDetails'] = 'Describe the equipment you need.';
        }
        break;

      case 8:
        $this->required($data, ['identificationFileId', 'taxFormFileId'], $e);
        break;

      case 9:
        foreach (['policiesAcknowledged', 'codeOfConductAcknowledged', 'informationAccurate'] as $f) {
          if (($data[$f] ?? FALSE) !== TRUE) {
            $e[$f] = 'You must acknowledge this statement.';
          }
        }
        $expected = trim(($all[1]['firstName'] ?? '') . ' ' . ($all[1]['lastName'] ?? ''));
        if (empty($data['signature'])) {
          $e['signature'] = 'Type your full name to sign.';
        }
        elseif ($expected !== '' && mb_strtolower(trim($data['signature'])) !== mb_strtolower($expected)) {
          $e['signature'] = 'The signature must match your legal name: ' . $expected . '.';
        }
        break;
    }
    return $e;
  }

  /**
   * Required fields.
   */
  private function required(array $data, array $fields, array &$e): void {
    foreach ($fields as $f) {
      if (!isset($data[$f]) || (is_string($data[$f]) && trim($data[$f]) === '')) {
        $e[$f] = 'This field is required.';
      }
    }
  }

  /**
   * Y-m-d dates.
   */
  private function date(array $data, string $f, array &$e): void {
    if (!empty($data[$f]) && !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $data[$f])) {
      $e[$f] = 'Use the YYYY-MM-DD format.';
    }
  }

  /**
   * Enumerations.
   */
  private function oneOf(array $data, string $f, array $allowed, array &$e): void {
    if (!isset($e[$f]) && !in_array($data[$f] ?? NULL, $allowed, TRUE)) {
      $e[$f] = 'Choose a valid option.';
    }
  }

}
