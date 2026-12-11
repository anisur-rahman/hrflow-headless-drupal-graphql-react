<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_onboarding\Unit;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\hrflow_onboarding\OnboardingValidator;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests server-side onboarding step validation.
 */
#[CoversClass(OnboardingValidator::class)]
final class OnboardingValidatorTest extends UnitTestCase {

  /**
   * The validator under test.
   */
  private OnboardingValidator $validator;

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->validator = new OnboardingValidator($this->createMock(EntityTypeManagerInterface::class));
  }

  /**
   * Step 1 requires adult age and valid marital status.
   */
  public function testPersonalInformation(): void {
    $errors = $this->validator->validateStep(1, [
      'firstName' => 'A',
      'lastName' => 'B',
      'dateOfBirth' => date('Y-m-d', strtotime('-10 years')),
      'maritalStatus' => 'unknown',
    ]);
    $this->assertArrayHasKey('dateOfBirth', $errors);
    $this->assertArrayHasKey('maritalStatus', $errors);
    $this->assertSame([], $this->validator->validateStep(1, [
      'firstName' => 'A',
      'lastName' => 'B',
      'dateOfBirth' => '1990-05-17',
      'maritalStatus' => 'single',
    ]));
  }

  /**
   * Step 2 validates email, phones and US ZIP codes.
   */
  public function testContactInformation(): void {
    $valid = [
      'email' => 'a@b.example', 'phone' => '(555) 123-4567', 'addressLine1' => '1 Main St',
      'city' => 'Washington', 'state' => 'DC', 'postalCode' => '20001', 'country' => 'US',
      'emergencyContactName' => 'Pat', 'emergencyContactPhone' => '555-111-2222',
    ];
    $this->assertSame([], $this->validator->validateStep(2, $valid));
    $errors = $this->validator->validateStep(2, ['email' => 'bad', 'postalCode' => 'ABC'] + $valid);
    $this->assertArrayHasKey('email', $errors);
    $this->assertArrayHasKey('postalCode', $errors);
  }

  /**
   * Step 5 requires dependents only when the answer is yes.
   */
  public function testConditionalDependents(): void {
    $this->assertSame([], $this->validator->validateStep(5, ['hasDependents' => FALSE]));
    $this->assertArrayHasKey('dependents', $this->validator->validateStep(5, [
      'hasDependents' => TRUE,
      'dependents' => [],
    ]));
    $errors = $this->validator->validateStep(5, [
      'hasDependents' => TRUE,
      'dependents' => [['name' => '', 'relationship' => 'cousin']],
    ]);
    $this->assertArrayHasKey('dependents.0.name', $errors);
    $this->assertArrayHasKey('dependents.0.relationship', $errors);
  }

  /**
   * Step 9 requires acknowledgments and a matching signature.
   */
  public function testElectronicSignature(): void {
    $all = [1 => ['firstName' => 'Wei', 'lastName' => 'Nguyen']];
    $accepted = ['policiesAcknowledged' => TRUE, 'codeOfConductAcknowledged' => TRUE, 'informationAccurate' => TRUE];
    $this->assertSame([], $this->validator->validateStep(9, $accepted + ['signature' => 'wei nguyen'], $all));
    $this->assertArrayHasKey('signature', $this->validator->validateStep(9, $accepted + ['signature' => 'Someone'], $all));
    $this->assertArrayHasKey('policiesAcknowledged', $this->validator->validateStep(9, ['signature' => 'Wei Nguyen'], $all));
  }

}
