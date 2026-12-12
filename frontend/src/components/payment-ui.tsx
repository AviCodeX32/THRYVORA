import { useState } from "react";
import {
  ShoppingBag,
  Car,
  Utensils,
  Play,
  Smartphone,
  Store,
  ShieldCheck,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { money, type Proposal, type Transaction } from "@/lib/mock-data";
import { useDemo } from "./demo-provider";
export function MerchantIcon({ merchant }: { merchant: string }) {
  const icon =
    merchant === "Amazon"
      ? ShoppingBag
      : merchant === "Uber"
        ? Car
        : /Zomato|Swiggy/.test(merchant)
          ? Utensils
          : merchant === "Netflix"
            ? Play
            : merchant === "Airtel"
              ? Smartphone
              : Store;
  const Icon = icon;
  return (
    <span
      className={`icon-box ${merchant === "Amazon" ? "amber" : merchant === "Uber" ? "blue" : "teal"}`}
    >
      <Icon size={17} />
    </span>
  );
}
export function Status({ status }: { status: string }) {
  return (
    <span className={`status ${status.toLowerCase()}`}>
      <span className="w-1 h-1 rounded-full bg-current" />
      {status}
    </span>
  );
}
export function DemoNotice() {
  return (
    <div className="notice">
      <Info size={14} className="shrink-0 text-primary" />
      Demo data only. AI proposes, you approve. No real money is moved.
    </div>
  );
}
export function ReviewDialog({
  proposal,
  onClose,
}: {
  proposal: Proposal | null;
  onClose: () => void;
}) {
  const { decide, limits } = useDemo();
  const [confirm, setConfirm] = useState(false);
  return (
    <Dialog
      open={Boolean(proposal)}
      onOpenChange={(open) => {
        if (!open) {
          setConfirm(false);
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogTitle>{confirm ? "Confirm demo payment" : "Review payment proposal"}</DialogTitle>
        <DialogDescription>
          {confirm
            ? "Your explicit approval is required. This is a simulation, not a real payment."
            : "Check the exact details before authorising this demo proposal."}
        </DialogDescription>
        {proposal && (
          <>
            <div className="flex items-center gap-3 py-4">
              <MerchantIcon merchant={proposal.merchant} />
              <div>
                <h3 className="font-semibold">{proposal.merchant}</h3>
                <p className="subtext">{proposal.description}</p>
              </div>
            </div>
            <div className="text-4xl font-semibold mb-3">
              {money(proposal.amount)}{" "}
              <span className="text-sm text-muted-foreground font-normal">INR</span>
            </div>
            <div className="space-y-3 text-xs border-y border-border py-4">
              {[
                ["Proposal ID", proposal.id],
                ["Status", proposal.status],
                ["Created", proposal.created],
                ["Expires", proposal.expires],
                ["Transaction limit", money(limits.transaction)],
                ["Available balance", money(24580)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="text-right">{value}</span>
                </div>
              ))}
            </div>
            <DemoNotice />
            {proposal.status === "Pending" ? (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    if (decide(proposal.id, false)) {
                      onClose();
                      setConfirm(false);
                    }
                  }}
                >
                  Reject payment
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    if (!confirm) {
                      setConfirm(true);
                      return;
                    }
                    if (decide(proposal.id, true)) {
                      onClose();
                      setConfirm(false);
                    }
                  }}
                >
                  <ShieldCheck />
                  {confirm ? "Confirm approval" : "Approve payment"}
                </Button>
              </div>
            ) : (
              <Status status={proposal.status} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function TransactionTable({
  transactions,
  compact = false,
}: {
  transactions: Transaction[];
  compact?: boolean;
}) {
  const [selected, setSelected] = useState<Transaction | null>(null);
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Merchant</th>
              {!compact && <th>Transaction ID</th>}
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              {!compact && <th>Type</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td>
                  <div className="flex gap-3 items-center">
                    <MerchantIcon merchant={t.merchant} />
                    <div>
                      <div className="font-semibold">{t.merchant}</div>
                      <div className="subtext text-[10px]">{t.category}</div>
                    </div>
                  </div>
                </td>
                {!compact && <td className="text-muted-foreground">{t.id}</td>}
                <td className="font-semibold">− {money(t.amount)}</td>
                <td className="text-muted-foreground">
                  {new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </td>
                <td>
                  <Status status={t.status} />
                </td>
                {!compact && (
                  <td>
                    <span
                      className={`text-[10px] font-semibold ${t.approvalType === "Auto" ? "text-primary" : "text-muted-foreground"}`}
                    >
                      {t.approvalType === "Auto" ? "Auto-Approved" : "Manual Approval"}
                    </span>
                  </td>
                )}
                <td>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`View ${t.id}`}
                    title="Transaction details"
                    onClick={() => setSelected(t)}
                  >
                    <ArrowUpRight size={14} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {transactions.length === 0 && (
          <div className="py-16 text-center subtext">No transactions match your filters.</div>
        )}
      </div>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Transaction details</DialogTitle>
          <DialogDescription>
            Mock transaction record — no real payment was processed.
          </DialogDescription>
          {selected && (
            <>
              <div className="flex gap-3 items-center">
                <MerchantIcon merchant={selected.merchant} />
                <h3 className="font-semibold">{selected.merchant}</h3>
              </div>
              <p className="text-3xl font-semibold">{money(selected.amount)}</p>
              <Status status={selected.status} />
              {[
                ["Transaction ID", selected.id],
                ["Description", selected.description],
                ["Date & time", new Date(selected.date).toLocaleString("en-IN")],
                ["Payment method", selected.method],
                ["Category", selected.category],
                [
                  "Approval type",
                  selected.approvalType === "Auto" ? "Auto-Approved" : "Manual Approval",
                ],
                ...(selected.policy ? [["Policy rule", selected.policy]] : []),
                ...(selected.checks
                  ? [
                      [
                        "Rules evaluated",
                        selected.checks.map((c) => `${c.passed ? "✓" : "✕"} ${c.rule}`).join(" · "),
                      ],
                    ]
                  : []),
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-5 text-sm border-t border-border pt-3"
                >
                  <span className="text-muted-foreground">{k}</span>
                  <span className="text-right">{v}</span>
                </div>
              ))}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
