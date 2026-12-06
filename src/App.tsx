import { useMemo, useState } from 'react';
import { AdminConfigView } from './components/AdminConfigView';
import { ClientsIntakeView } from './components/ClientsIntakeView';
import { DashboardView } from './components/DashboardView';
import { DispatchLockModal } from './components/DispatchLockModal';
import { MasterSalesView } from './components/MasterSalesView';
import { ProductMasterView } from './components/ProductMasterView';
import { ProductionTrackerView } from './components/ProductionTrackerView';
import { SopStudioView } from './components/SopStudioView';
import { TaskEscalationDrawer } from './components/TaskEscalationDrawer';
import { SafetyRequest, TimedSafetyModal } from './components/TimedSafetyModal';
import { TopNav } from './components/TopNav';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import {
  INITIAL_BOQS,
  INITIAL_CLIENTS,
  INITIAL_FABRIC_SOPS,
  INITIAL_ORDERS,
  INITIAL_PAYMENTS,
  INITIAL_PRODUCTS,
  INITIAL_REPS,
  INITIAL_SCHEMA_FIELDS,
  INITIAL_SOPS,
  INITIAL_TASKS,
} from './data/seedData';
import {
  BoqSheet,
  Client,
  ClientType,
  FabricSopRecord,
  MeasurementSnapshot,
  MediaAttachment,
  NavTab,
  Order,
  PaymentRecord,
  ProductMaster,
  Role,
  SalesRepProfile,
  SopRecord,
  SystemSchemaField,
  TaskItem,
} from './types/domain';
import { getNextStage, getPreviousStage } from './utils/pipeline';
import { canAccessTab, canViewTask, getDefaultTabForRole } from './utils/rbac';

export function App() {
  const [activeRole, setActiveRole] = useState<Role>('Owner');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [tasksDrawerOpen, setTasksDrawerOpen] = useState(false);

  const [products, setProducts] = useState<ProductMaster[]>(INITIAL_PRODUCTS);
  const [sops, setSops] = useState<SopRecord[]>(INITIAL_SOPS);
  const [fabricSops, setFabricSops] = useState<FabricSopRecord[]>(INITIAL_FABRIC_SOPS);
  const [boqs, setBoqs] = useState<BoqSheet[]>(INITIAL_BOQS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [reps, setReps] = useState<SalesRepProfile[]>(INITIAL_REPS);
  const [schemaFields, setSchemaFields] = useState<SystemSchemaField[]>(
    INITIAL_SCHEMA_FIELDS
  );

  const [dispatchLockOrder, setDispatchLockOrder] = useState<Order | null>(null);
  const [safetyRequest, setSafetyRequest] = useState<SafetyRequest | null>(null);
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [transactionOrderId, setTransactionOrderId] = useState<string | null>(null);

  const handleRoleChange = (nextRole: Role) => {
    setActiveRole(nextRole);
    setFocusedOrderId(null);
    setTransactionOrderId(null);
    if (!canAccessTab(nextRole, activeTab)) {
      setActiveTab(getDefaultTabForRole(nextRole));
    }
  };

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab !== 'production') setFocusedOrderId(null);
    if (tab !== 'transactions') setTransactionOrderId(null);
  };

  const handleNavigateToOrder = (orderId: string) => {
    setFocusedOrderId(orderId);
    setActiveTab('production');
  };

  const handleViewTransactions = (orderId: string) => {
    setTransactionOrderId(orderId);
    setActiveTab('transactions');
  };

  const nowMs = Date.now();
  const visibleTasks = useMemo(
    () => tasks.filter((t) => canViewTask(activeRole, t, nowMs)),
    [activeRole, nowMs, tasks]
  );

  const pendingTaskCount = useMemo(
    () => visibleTasks.filter((t) => !t.completed).length,
    [visibleTasks]
  );

  const escalatedCount = useMemo(
    () =>
      visibleTasks.filter(
        (t) => !t.completed && new Date(t.dueAt).getTime() < nowMs
      ).length,
    [nowMs, visibleTasks]
  );

  // Product Master handlers
  const handleAddProduct = (product: ProductMaster) => {
    setProducts((prev) => [product, ...prev]);
  };

  const handleUpdateProduct = (updated: ProductMaster) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleApproveProductSop = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, sopStatus: 'Approved' } : p
      )
    );
  };

  // SOP Studio handlers
  const handleSaveSop = (sop: SopRecord, isNew: boolean) => {
    if (isNew) {
      setSops((prev) => [sop, ...prev]);
    } else {
      setSops((prev) => prev.map((s) => (s.id === sop.id ? sop : s)));
    }
  };

  const handleApproveSopRecord = (sopId: string) => {
    setSops((prev) =>
      prev.map((s) => (s.id === sopId ? { ...s, status: 'Approved' } : s))
    );
  };

  const handleDeleteSop = (sopId: string) => {
    setSops((prev) => prev.filter((s) => s.id !== sopId));
  };

  const handleAddFabricSop = (fsop: FabricSopRecord) => {
    setFabricSops((prev) => [fsop, ...prev]);
  };

  const handleApproveFabricSop = (id: string) => {
    setFabricSops((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: 'Approved' } : f))
    );
  };

  const handleSaveBoq = (boq: BoqSheet, isNew: boolean) => {
    if (isNew) {
      setBoqs((prev) => [boq, ...prev]);
    } else {
      setBoqs((prev) => prev.map((b) => (b.id === boq.id ? boq : b)));
    }
  };

  const handleApproveBoq = (boqId: string) => {
    setBoqs((prev) =>
      prev.map((b) => (b.id === boqId ? { ...b, status: 'Approved' } : b))
    );
  };

  const handleDeleteBoq = (boqId: string) => {
    setBoqs((prev) => prev.filter((b) => b.id !== boqId));
  };

  // Client & Order Intake handlers
  const handleAddClient = (client: Client) => {
    setClients((prev) => [client, ...prev]);
  };

  const handleUpdateClient = (updated: Client) => {
    setClients((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
  };

  const handleDeleteClient = (clientId: string) => {
    setClients((prev) => prev.filter((c) => c.id !== clientId));
  };

  const handleToggleVip = (clientId: string) => {
    setClients((prev) =>
      prev.map((c) => (c.id === clientId ? { ...c, isVip: !c.isVip } : c))
    );
  };

  const handleToggleChannel = (clientId: string, channel: ClientType) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id !== clientId) return c;
        const has = c.channels.includes(channel);
        if (has && c.channels.length === 1) return c; // keep at least 1 channel
        const nextChannels = has
          ? c.channels.filter((ch) => ch !== channel)
          : [...c.channels, channel];
        return { ...c, channels: nextChannels };
      })
    );
  };

  const handleAddMeasurement = (
    clientId: string,
    snapshot: MeasurementSnapshot
  ) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, measurements: [...c.measurements, snapshot] }
          : c
      )
    );
  };

  const handleCreateOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
    setReps((prev) =>
      prev.map((r) =>
        r.id === order.assignedRepId
          ? { ...r, convertedCount: r.convertedCount + 1 }
          : r
      )
    );
    setActiveTab('sales');
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleUpdateOrderNotes = (orderId: string, notes: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, referenceNotes: notes } : o))
    );
  };

  const handleUpdateOrderImages = (orderId: string, images: MediaAttachment[]) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, images } : o))
    );
  };

  // Sales & Payment Audit handlers
  const handleRecordPayment = (payment: PaymentRecord) => {
    setPayments((prev) => [payment, ...prev]);
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== payment.orderId) return o;
        const nextPaid = Math.min(o.totalValue, o.advancePaid + payment.amount);
        const nextDue = Math.max(0, o.totalValue - nextPaid);
        return {
          ...o,
          advancePaid: nextPaid,
          balanceDue: nextDue,
          dealStage:
            o.dealStage === 'Quotation' ? 'Advance Confirmed' : o.dealStage,
        };
      })
    );
  };

  const completeDispatch = (orderId: string, overrideReason?: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const completedSet = new Set(o.completedStages);
        o.stages.forEach((s) => completedSet.add(s));
        return {
          ...o,
          currentStage: 'Dispatched',
          dealStage: 'Dispatched',
          completedStages: Array.from(completedSet),
          dispatchOverride: overrideReason
            ? {
                overriddenBy: activeRole,
                overriddenAt: new Date().toISOString().split('T')[0],
                reason: overrideReason,
              }
            : o.dispatchOverride,
        };
      })
    );
  };

  const handleRequestDispatch = (order: Order) => {
    if (order.balanceDue > 0) {
      setDispatchLockOrder(order);
      return;
    }
    completeDispatch(order.id);
  };

  const handleOverrideDispatch = (orderId: string, reason: string) => {
    completeDispatch(orderId, reason);
  };

  // Manufacturing Stage, Step Reversal, Refinish & Trial Alteration handlers
  const handleAdvanceStage = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const next = getNextStage(o.stages, o.currentStage);
        if (!next) return o;
        const completedSet = new Set(o.completedStages);
        completedSet.add(o.currentStage);
        return {
          ...o,
          completedStages: Array.from(completedSet),
          currentStage: next,
          refinishFlagged: false,
          dealStage:
            next === 'Order Completion'
              ? 'Ready for Dispatch'
              : o.dealStage === 'Advance Confirmed'
              ? 'In Production'
              : o.dealStage,
        };
      })
    );
  };

  const handleRevertStage = (orderId: string, reason: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const prevStage = getPreviousStage(o.stages, o.currentStage);
        if (!prevStage) return o;
        return {
          ...o,
          completedStages: o.completedStages.filter(
            (st) => st !== prevStage && st !== o.currentStage
          ),
          currentStage: prevStage,
          dealStage: 'In Production',
          revertLog: [
            ...o.revertLog,
            {
              id: `rev-${Date.now()}`,
              fromStage: o.currentStage,
              toStage: prevStage,
              reason,
              revertedBy: activeRole,
              revertedAt: new Date().toISOString().split('T')[0],
            },
          ],
        };
      })
    );
  };

  const handleTriggerRefinish = (orderId: string, notes: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          reworkCount: o.reworkCount + 1,
          refinishFlagged: true,
          alterationLog: [
            ...o.alterationLog,
            {
              id: `ref-${Date.now()}`,
              stage: o.currentStage,
              loggedAt: new Date().toISOString().split('T')[0],
              loggedBy: activeRole,
              notes,
              kind: 'Refinish',
            },
          ],
        };
      })
    );
  };

  const handleClearRefinish = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, refinishFlagged: false } : o
      )
    );
  };

  const handleLogAlteration = (
    orderId: string,
    notes: string,
    routedTo: 'Stitching' | 'Embroidery'
  ) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const routeIdx = o.stages.indexOf(routedTo);
        const preservedCompleted = o.completedStages.filter((st) => {
          const idx = o.stages.indexOf(st);
          return idx !== -1 && idx < routeIdx;
        });

        return {
          ...o,
          alterationCount: o.alterationCount + 1,
          reworkCount: o.reworkCount + 1,
          alterationLog: [
            ...o.alterationLog,
            {
              id: `alt-${Date.now()}`,
              stage: 'Trial',
              loggedAt: new Date().toISOString().split('T')[0],
              loggedBy: activeRole,
              notes,
              routedToStage: routedTo,
              kind: 'Trial Alteration',
            },
          ],
          completedStages: preservedCompleted,
          currentStage: routedTo,
          dealStage: 'In Production',
        };
      })
    );
  };

  // Task Drawer handlers
  const handleToggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTask = (task: TaskItem) => {
    setTasks((prev) => [task, ...prev]);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleToggleSchemaMask = (fieldId: string) => {
    setSchemaFields((prev) =>
      prev.map((f) =>
        f.id === fieldId ? { ...f, maskedForOps: !f.maskedForOps } : f
      )
    );
  };

  const lockClientName =
    clients.find((c) => c.id === dispatchLockOrder?.clientId)?.name ??
    'Unknown Client';

  const txOrder = orders.find((o) => o.id === transactionOrderId);

  return (
    <div className="min-h-screen bg-[#f6f6f6] text-[#022021]">
      <TopNav
        activeRole={activeRole}
        onRoleChange={handleRoleChange}
        activeTab={activeTab === 'transactions' ? 'sales' : activeTab}
        onTabChange={handleTabChange}
        escalatedCount={escalatedCount}
        pendingTaskCount={pendingTaskCount}
        onOpenTasks={() => setTasksDrawerOpen(true)}
      />

      <main className="mx-auto max-w-[1440px] px-6 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            activeRole={activeRole}
            orders={orders}
            clients={clients}
            products={products}
            boqs={boqs}
            reps={reps}
            tasks={tasks}
            onNavigateToOrder={handleNavigateToOrder}
            onUpdateOrderNotes={handleUpdateOrderNotes}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'products' && (
          <ProductMasterView
            activeRole={activeRole}
            products={products}
            orders={orders}
            clients={clients}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onApproveSop={handleApproveProductSop}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'sop-studio' && (
          <SopStudioView
            activeRole={activeRole}
            sops={sops}
            fabricSops={fabricSops}
            boqs={boqs}
            products={products}
            onSaveSop={handleSaveSop}
            onApproveSop={handleApproveSopRecord}
            onDeleteSop={handleDeleteSop}
            onAddFabricSop={handleAddFabricSop}
            onApproveFabricSop={handleApproveFabricSop}
            onSaveBoq={handleSaveBoq}
            onApproveBoq={handleApproveBoq}
            onDeleteBoq={handleDeleteBoq}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'clients' && (
          <ClientsIntakeView
            activeRole={activeRole}
            clients={clients}
            orders={orders}
            products={products}
            onAddClient={handleAddClient}
            onUpdateClient={handleUpdateClient}
            onDeleteClient={handleDeleteClient}
            onToggleVip={handleToggleVip}
            onToggleChannel={handleToggleChannel}
            onAddMeasurement={handleAddMeasurement}
            onCreateOrder={handleCreateOrder}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'sales' && (
          <MasterSalesView
            activeRole={activeRole}
            orders={orders}
            clients={clients}
            products={products}
            onViewTransactions={handleViewTransactions}
            onRequestDispatch={handleRequestDispatch}
            onDeleteOrder={handleDeleteOrder}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'transactions' && txOrder && (
          <TransactionHistoryView
            order={txOrder}
            client={clients.find((c) => c.id === txOrder.clientId)}
            product={products.find((p) => p.id === txOrder.productId)}
            payments={payments}
            activeRole={activeRole}
            onBack={() => handleTabChange('sales')}
            onRecordPayment={handleRecordPayment}
          />
        )}

        {activeTab === 'production' && (
          <ProductionTrackerView
            activeRole={activeRole}
            orders={orders}
            clients={clients}
            products={products}
            focusedOrderId={focusedOrderId}
            onClearFocus={() => setFocusedOrderId(null)}
            onAdvanceStage={handleAdvanceStage}
            onRevertStage={handleRevertStage}
            onTriggerRefinish={handleTriggerRefinish}
            onClearRefinish={handleClearRefinish}
            onUpdateOrderImages={handleUpdateOrderImages}
            onRequestDispatch={handleRequestDispatch}
            onLogAlteration={handleLogAlteration}
            onRequestSafety={setSafetyRequest}
          />
        )}

        {activeTab === 'admin-config' && (
          <AdminConfigView
            activeRole={activeRole}
            schemaFields={schemaFields}
            products={products}
            onToggleSchemaMask={handleToggleSchemaMask}
          />
        )}
      </main>

      <TaskEscalationDrawer
        open={tasksDrawerOpen}
        onClose={() => setTasksDrawerOpen(false)}
        activeRole={activeRole}
        tasks={tasks}
        orders={orders}
        products={products}
        clients={clients}
        onToggleTask={handleToggleTask}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onRequestSafety={setSafetyRequest}
      />

      <DispatchLockModal
        order={dispatchLockOrder}
        clientName={lockClientName}
        activeRole={activeRole}
        onClose={() => setDispatchLockOrder(null)}
        onOverrideDispatch={handleOverrideDispatch}
      />

      <TimedSafetyModal
        request={safetyRequest}
        onClose={() => setSafetyRequest(null)}
      />
    </div>
  );
}

export default App;
