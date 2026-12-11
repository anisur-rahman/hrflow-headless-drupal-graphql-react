<?php

declare(strict_types=1);

namespace Drupal\Tests\hrflow_leave\Kernel;

use Drupal\hrflow_core\Exception\HrflowException;
use Drupal\hrflow_core\Exception\ValidationException;
use Drupal\Tests\hrflow_core\Kernel\HrflowKernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Leave submission, approval workflow and balance calculations.
 */
#[Group('hrflow')]
final class LeaveWorkflowTest extends HrflowKernelTestBase {

  /**
   * Submit, approve and cancel; balances must stay consistent.
   */
  public function testSubmitApproveCancel(): void {
    [$managerAccount, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([], ['hire_date' => '2020-01-06']);
    $employee->set('manager', $manager->id())->save();
    $this->container->get('hrflow_employee.access')->reset();
    $leave = $this->container->get('hrflow_leave.service');
    $approvals = $this->container->get('hrflow_approval.service');

    $start = $this->futureMonday();
    $end = date('Y-m-d', strtotime("$start +4 days"));
    $year = (int) substr($start, 0, 4);

    $this->setCurrentUser($employeeAccount);
    $request = $leave->submit($employee, 'annual', $start, $end, 'Vacation');
    $this->assertSame('pending', $request->get('status')->value);
    $this->assertEquals(5, $request->get('days')->value);
    $balance = $leave->getBalance((int) $employee->id(), 'annual', $year);
    $this->assertEquals(5, $balance->get('pending')->value);

    // Overlapping requests are rejected.
    try {
      $leave->submit($employee, 'annual', $start, $start, '');
      $this->fail('Overlap must be rejected.');
    }
    catch (ValidationException $e) {
      $this->assertStringContainsString('overlap', $e->getMessage());
    }

    $approval = $approvals->findPendingFor('hr_leave_request', (int) $request->id());
    $this->assertSame((int) $manager->id(), $approval->targetId('approver'), 'Routed to the manager.');

    // The employee cannot approve their own request.
    try {
      $approvals->decide((int) $approval->id(), TRUE, '', $employeeAccount);
      $this->fail('Self approval must be forbidden.');
    }
    catch (HrflowException $e) {
      $this->assertSame(HrflowException::FORBIDDEN, $e->getErrorCode());
    }

    // An unrelated user cannot approve either.
    [$otherAccount] = $this->createStaff([]);
    try {
      $approvals->decide((int) $approval->id(), TRUE, '', $otherAccount);
      $this->fail('Unauthorized approval must be forbidden.');
    }
    catch (HrflowException $e) {
      $this->assertSame(HrflowException::FORBIDDEN, $e->getErrorCode());
    }

    $this->setCurrentUser($managerAccount);
    $approvals->decide((int) $approval->id(), TRUE, 'Enjoy', $managerAccount);
    $request = $this->reload('hr_leave_request', (int) $request->id());
    $this->assertSame('approved', $request->get('status')->value);
    $this->assertSame((int) $manager->id(), $request->targetId('decided_by'));
    $balance = $this->reload('hr_leave_balance', (int) $balance->id());
    $this->assertEquals(0, $balance->get('pending')->value);
    $this->assertEquals(5, $balance->get('used')->value);
    $this->assertEquals(15, $balance->available());

    // Deciding twice is a conflict.
    try {
      $approvals->decide((int) $approval->id(), TRUE, '', $managerAccount);
      $this->fail('Second decision must fail.');
    }
    catch (HrflowException $e) {
      $this->assertSame(HrflowException::CONFLICT, $e->getErrorCode());
    }

    // The employee is notified of the decision.
    $notifications = $this->container->get('entity_type.manager')->getStorage('hr_notification')->loadByProperties(['recipient' => $employeeAccount->id()]);
    $this->assertNotEmpty(array_filter($notifications, fn($n) => str_contains($n->get('message')->value, 'approved')));

    // Cancelling future approved leave restores the balance.
    $this->setCurrentUser($employeeAccount);
    $leave->cancel($request);
    $balance = $this->reload('hr_leave_balance', (int) $balance->id());
    $this->assertEquals(0, $balance->get('used')->value);
    $this->assertEquals(20, $balance->available());
  }

  /**
   * Rejections need a comment and release the pending days.
   */
  public function testRejectionRequiresComment(): void {
    [$managerAccount, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([]);
    $employee->set('manager', $manager->id())->save();
    $this->container->get('hrflow_employee.access')->reset();
    $this->setCurrentUser($employeeAccount);
    $start = $this->futureMonday(6);
    $request = $this->container->get('hrflow_leave.service')->submit($employee, 'sick', $start, $start, 'Flu');
    $approvals = $this->container->get('hrflow_approval.service');
    $approval = $approvals->findPendingFor('hr_leave_request', (int) $request->id());

    $this->setCurrentUser($managerAccount);
    try {
      $approvals->decide((int) $approval->id(), FALSE, '  ', $managerAccount);
      $this->fail('Rejection without comment must fail.');
    }
    catch (ValidationException $e) {
      $this->assertArrayHasKey('comment', $e->getFieldErrors());
    }
    $approvals->decide((int) $approval->id(), FALSE, 'Coverage gap', $managerAccount);
    $request = $this->reload('hr_leave_request', (int) $request->id());
    $this->assertSame('rejected', $request->get('status')->value);
    $this->assertSame('Coverage gap', $request->get('decision_comment')->value);
    $balance = $this->container->get('hrflow_leave.service')->getBalance((int) $employee->id(), 'sick', (int) substr($start, 0, 4));
    $this->assertEquals(0, $balance->get('pending')->value);
  }

  /**
   * Balance limits, validation and multi-level approval for long leave.
   */
  public function testBalanceAndMultiLevelApproval(): void {
    [$managerAccount, $manager] = $this->createStaff([]);
    [$employeeAccount, $employee] = $this->createStaff([]);
    $employee->set('manager', $manager->id())->save();
    $hrAccount = $this->createUser(['access hrflow api', 'process hr approvals']);
    $this->container->get('hrflow_employee.access')->reset();
    $leave = $this->container->get('hrflow_leave.service');
    $approvals = $this->container->get('hrflow_approval.service');
    $this->setCurrentUser($employeeAccount);

    $start = $this->futureMonday(8);
    // Personal leave entitlement is 3 days.
    try {
      $leave->submit($employee, 'personal', $start, date('Y-m-d', strtotime("$start +4 days")), '');
      $this->fail('Insufficient balance must be rejected.');
    }
    catch (ValidationException $e) {
      $this->assertStringContainsString('Insufficient balance', $e->getMessage());
    }

    try {
      $leave->submit($employee, 'annual', $start, date('Y-m-d', strtotime("$start -3 days")), '');
      $this->fail('End before start must be rejected.');
    }
    catch (ValidationException $e) {
      $this->assertArrayHasKey('endDate', $e->getFieldErrors());
    }

    // More than 10 working days requires manager + HR approval.
    $end = date("Y-m-d", strtotime("$start +15 days"));
    $request = $leave->submit($employee, 'unpaid', $start, $end, 'Sabbatical');
    $approval = $approvals->findPendingFor('hr_leave_request', (int) $request->id());
    $this->assertSame(['manager', 'hr'], $approval->getLevels());

    $approvals->decide((int) $approval->id(), TRUE, '', $managerAccount);
    $approval = $this->reload('hr_approval', (int) $approval->id());
    $this->assertTrue($approval->isPending(), 'Still pending at the HR level.');
    $this->assertSame('hr', $approval->get('approver_role')->value);
    $this->assertSame('pending', $this->reload('hr_leave_request', (int) $request->id())->get('status')->value);

    $this->assertFalse($approvals->canDecide($approval, $managerAccount), 'Manager cannot decide the HR level.');
    $approvals->decide((int) $approval->id(), TRUE, 'OK', $hrAccount);
    $this->assertSame('approved', $this->reload('hr_leave_request', (int) $request->id())->get('status')->value);
    $this->assertCount(3, $this->reload('hr_approval', (int) $approval->id())->json('history'));
  }

  /**
   * Overdue approvals escalate to the next manager.
   */
  public function testEscalation(): void {
    [, $director] = $this->createStaff([]);
    [, $manager] = $this->createStaff([], ['manager' => NULL]);
    $manager->set('manager', $director->id())->save();
    [$employeeAccount, $employee] = $this->createStaff([]);
    $employee->set('manager', $manager->id())->save();
    $this->container->get('hrflow_employee.access')->reset();
    $this->setCurrentUser($employeeAccount);
    $start = $this->futureMonday(10);
    $request = $this->container->get('hrflow_leave.service')->submit($employee, 'annual', $start, $start, '');
    $approvals = $this->container->get('hrflow_approval.service');
    $approval = $approvals->findPendingFor('hr_leave_request', (int) $request->id());
    $approval->set('assigned', strtotime('-10 days'))->save();

    $this->assertSame(1, $approvals->escalateOverdue());
    $approval = $this->reload('hr_approval', (int) $approval->id());
    $this->assertSame((int) $director->id(), $approval->targetId('approver'));
    $history = $approval->json('history');
    $this->assertSame('escalated', end($history)['action']);
  }

  /**
   * Reloads an entity bypassing the static cache.
   */
  private function reload(string $type, int $id) {
    $storage = $this->container->get('entity_type.manager')->getStorage($type);
    $storage->resetCache([$id]);
    return $storage->load($id);
  }

}
