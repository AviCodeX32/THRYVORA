import { useState } from "react";
import { Search, ArrowLeftRight, RotateCcw } from "lucide-react";
import { AppShell } from "./app-shell";
import { useDemo } from "./demo-provider";
import { Button } from "./ui/button";
import { TransactionTable, DemoNotice } from "./payment-ui";
import { categories, money } from "@/lib/mock-data";
export function TransactionsPage() {
  const { transactions } = useDemo();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [date, setDate] = useState("");
  const [type, setType] = useState("All types");
  const [sort, setSort] = useState("newest");
  const filtered = transactions
    .filter(
      (t) =>
        `${t.merchant} ${t.id} ${t.description}`.toLowerCase().includes(search.toLowerCase()) &&
        (status === "All statuses" || t.status === status) &&
        (category === "All categories" || t.category === category) &&
        (type === "All types" || (type === "Auto-Approved") === (t.approvalType === "Auto")) &&
        (!date || t.date.slice(0, 10) === date),
    )
    .sort((a, b) =>
      sort === "high"
        ? b.amount - a.amount
        : sort === "low"
          ? a.amount - b.amount
          : sort === "oldest"
            ? +new Date(a.date) - +new Date(b.date)
            : +new Date(b.date) - +new Date(a.date),
    );
  return (
    <AppShell>
      <div className="mb-7">
        <div className="eyebrow mb-2">Every payment, accounted for</div>
        <h1 className="text-[28px] font-semibold">Transaction history</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          A transparent record of your demo payment activity.
        </p>
      </div>
      <DemoNotice />
      <div className="grid sm:grid-cols-3 gap-4 my-6">
        {[
          ["Total transactions", String(transactions.length)],
          ["Successful", String(transactions.filter((t) => t.status === "Successful").length)],
          [
            "Demo total",
            money(
              transactions
                .filter((t) => t.status === "Successful")
                .reduce((sum, t) => sum + t.amount, 0),
            ),
          ],
        ].map(([k, v]) => (
          <div key={k} className="panel p-5">
            <p className="subtext">{k}</p>
            <p className="text-2xl font-semibold mt-2">{v}</p>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="p-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-3.5 text-muted-foreground" size={15} />
            <input
              className="w-full text-xs pl-9"
              aria-label="Search transactions"
              placeholder="Search merchant, description or ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by status"
            className="text-xs"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All statuses", "Successful", "Failed", "Rejected", "Blocked", "Pending"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            className="text-xs"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["All categories", ...categories].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter by approval type"
            className="text-xs"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {["All types", "Manual Approval", "Auto-Approved"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Filter by date"
            className="text-xs"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <select
            aria-label="Sort transactions"
            className="text-xs"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="high">Amount: high to low</option>
            <option value="low">Amount: low to high</option>
          </select>
          <Button
            variant="ghost"
            size="icon"
            title="Reset filters"
            aria-label="Reset filters"
            onClick={() => {
              setSearch("");
              setStatus("All statuses");
              setCategory("All categories");
              setDate("");
              setType("All types");
              setSort("newest");
            }}
          >
            <RotateCcw />
          </Button>
        </div>
        <TransactionTable transactions={filtered} />
        <div className="flex items-center gap-2 p-5 border-t border-border subtext text-[10px]">
          <ArrowLeftRight size={13} /> Showing {filtered.length} of {transactions.length} demo
          transactions
        </div>
      </section>
    </AppShell>
  );
}
