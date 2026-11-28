import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  allocate,
  INITIAL_EMPLOYEES,
  INITIAL_INITIATIVES,
  type AllocationResult,
  type EmployeeOffer,
  type InitiativeRequest,
} from "@/engine";

const STORAGE_KEY = "kontaktbanken_state_v1";

interface StoredState {
  employees: EmployeeOffer[];
  initiatives: InitiativeRequest[];
  cancelledEmployeeIds: string[];
}

interface KontaktbankenContextValue {
  employees: EmployeeOffer[];
  initiatives: InitiativeRequest[];
  cancelledEmployeeIds: string[];
  allocation: AllocationResult;
  lastRunAt: string | null;
  runAllocation: () => void;
  addEmployeeOffer: (offer: Omit<EmployeeOffer, "id">) => EmployeeOffer;
  addInitiativeRequest: (request: Omit<InitiativeRequest, "id">) => InitiativeRequest;
  cancelEmployeeForMarch: (employeeId: string) => {
    before: AllocationResult;
    after: AllocationResult;
  };
  restoreEmployeeForMarch: (employeeId: string) => void;
}

const KontaktbankenContext = createContext<KontaktbankenContextValue | null>(null);

export function KontaktbankenProvider({ children }: { children: ReactNode }) {
  const [employees, setEmployees] = useState<EmployeeOffer[]>(INITIAL_EMPLOYEES);
  const [initiatives, setInitiatives] = useState<InitiativeRequest[]>(INITIAL_INITIATIVES);
  const [cancelledEmployeeIds, setCancelledEmployeeIds] = useState<string[]>([]);
  const [runCounter, setRunCounter] = useState(0);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredState>;
        if (Array.isArray(parsed.employees)) setEmployees(parsed.employees);
        if (Array.isArray(parsed.initiatives)) setInitiatives(parsed.initiatives);
        if (Array.isArray(parsed.cancelledEmployeeIds)) {
          setCancelledEmployeeIds(parsed.cancelledEmployeeIds);
        }
      }
    } catch {
      // Ignorera trasig lokal lagring
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredState = { employees, initiatives, cancelledEmployeeIds };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorera lagringsfel
    }
  }, [employees, initiatives, cancelledEmployeeIds, hydrated]);

  const allocation = useMemo(() => {
    void runCounter;
    return allocate({ employees, initiatives, cancelledEmployeeIds });
  }, [employees, initiatives, cancelledEmployeeIds, runCounter]);

  const runAllocation = () => {
    setRunCounter((c) => c + 1);
    setLastRunAt(
      new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    );
  };

  const addEmployeeOffer = (offer: Omit<EmployeeOffer, "id">) => {
    const nextNum = employees.length + 1;
    const created: EmployeeOffer = { ...offer, id: `M${nextNum}` };
    setEmployees((prev) => [...prev, created]);
    return created;
  };

  const addInitiativeRequest = (request: Omit<InitiativeRequest, "id">) => {
    const nextNum = initiatives.length + 1;
    const created: InitiativeRequest = { ...request, id: `I${nextNum}` };
    setInitiatives((prev) => [...prev, created]);
    return created;
  };

  const cancelEmployeeForMarch = (employeeId: string) => {
    const before = allocate({ employees, initiatives, cancelledEmployeeIds });
    const nextCancelled = cancelledEmployeeIds.includes(employeeId)
      ? cancelledEmployeeIds
      : [...cancelledEmployeeIds, employeeId];
    setCancelledEmployeeIds(nextCancelled);
    const after = allocate({ employees, initiatives, cancelledEmployeeIds: nextCancelled });
    return { before, after };
  };

  const restoreEmployeeForMarch = (employeeId: string) => {
    setCancelledEmployeeIds((prev) => prev.filter((id) => id !== employeeId));
  };

  return (
    <KontaktbankenContext.Provider
      value={{
        employees,
        initiatives,
        cancelledEmployeeIds,
        allocation,
        lastRunAt,
        runAllocation,
        addEmployeeOffer,
        addInitiativeRequest,
        cancelEmployeeForMarch,
        restoreEmployeeForMarch,
      }}
    >
      {children}
    </KontaktbankenContext.Provider>
  );
}

export function useKontaktbanken() {
  const ctx = useContext(KontaktbankenContext);
  if (!ctx) {
    throw new Error("useKontaktbanken måste användas inom KontaktbankenProvider");
  }
  return ctx;
}