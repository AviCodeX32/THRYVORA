import { useState } from "react";
import { ShieldCheck, Search, ArrowUpRight, Clock3 } from "lucide-react";
import { AppShell } from "./app-shell";
import { useDemo } from "./demo-provider";
import { Button } from "./ui/button";
import { DemoNotice, MerchantIcon, Status, ReviewDialog } from "./payment-ui";
import { money, type Proposal } from "@/lib/mock-data";
export function ApprovalsPage() {
  const { proposals, limits } = useDemo();
  const [filter, setFilter] = useState("Pending");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Proposal | null>(null);
  const visible = proposals.filter(
    (p) =>
      (filter === "All" || p.status === filter) &&
      `${p.merchant} ${p.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <AppShell>
      <div className="mb-7">
        <div className="eyebrow mb-2">You have the final say</div>
        <h1 className="text-[28px] font-semibold">Payment approvals</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Review every detail. Authorise only what you intend.
        </p>
      </div>
      <DemoNotice />
      <div className="flex flex-wrap justify-between gap-4 my-6">
        <div className="flex flex-wrap gap-1">
          {["Pending", "Approved", "Rejected", "Blocked", "Expired", "Failed", "All"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={s === filter ? "secondary" : "ghost"}
              className={s === filter ? "text-primary" : "text-muted-foreground"}
              onClick={() => setFilter(s)}
            >
              {s}
              {s === "Pending" && (
                <span className="status pending">
                  {proposals.filter((p) => p.status === "Pending").length}
                </span>
              )}
            </Button>
          ))}
        </div>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-3.5 text-muted-foreground" />
          <input
            aria-label="Search proposals"
            placeholder="Search merchant or ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs w-full"
          />
        </div>
      </div>
      <div className="grid md:grid-cols-2 2xl:grid-cols-3 gap-5">
        {visible.map((p) => (
          <article key={p.id} className="panel p-6">
            <div className="flex justify-between gap-3">
              <div className="flex gap-3 items-center">
                <MerchantIcon merchant={p.merchant} />
                <div>
                  <h2 className="font-semibold">{p.merchant}</h2>
                  <span className="subtext">{p.category}</span>
                </div>
              </div>
              <Status status={p.status} />
            </div>
            <p className="text-[30px] font-semibold mt-6">
              {money(p.amount)}{" "}
              <span className="text-xs text-muted-foreground font-normal">INR</span>
            </p>
            <p className="subtext mt-1 min-h-10">{p.description}</p>
            <dl className="my-5 border-y border-border py-4 space-y-2.5 text-xs">
              {[
                ["Proposal", p.id],
                ["Created", p.created],
                ["Expires", p.expires],
                ["Transaction limit", money(limits.transaction)],
                ["Available balance", money(24580)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <Button
              className="w-full"
              variant={p.status === "Pending" ? "default" : "outline"}
              onClick={() => setSelected(p)}
            >
              {p.status === "Pending" ? <ShieldCheck /> : <ArrowUpRight />}
              {p.status === "Pending" ? "Review proposal" : "View proposal"}
            </Button>
          </article>
        ))}
      </div>
      {visible.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Clock3 className="mx-auto mb-4" />
          <h2 className="font-semibold">Nothing here right now</h2>
          <p className="subtext mt-2">Try another status or search.</p>
        </div>
      )}
      <ReviewDialog proposal={selected} onClose={() => setSelected(null)} />
    </AppShell>
  );
}
