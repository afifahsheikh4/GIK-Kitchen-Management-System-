import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LogOut,
  Users,
  TrendingUp,
  Flame,
  PiggyBank,
  AlertTriangle,
  Camera,
  Download,
  Mail,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { clearSession, getSession } from "@/lib/session";
import { fmtPKR, fmtTime, sameDay } from "@/lib/kitchen";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";

interface Student {
  reg_no: string;
  name: string;
  floor: string;
  deposit_amount: number;
  penalty_strikes: number;
  ban_until_date: string | null;
}
interface Booking {
  id: string;
  reg_no: string;
  slot_start_time: string;
  slot_end_time: string;
  slot_duration: number;
  check_in_time: string | null;
  check_out_time: string | null;
  actual_minutes: number | null;
  photo_url: string | null;
  is_cleaned: boolean;
}
interface Settings {
  gas_rate: number;
  cleaning_charge: number;
  one_time_cost_remaining: number;
  recovery_target_years: number;
  total_recovered: number;
}

const TOTAL_INVESTMENT = 1_000_000;

const AdminDashboard = () => {
  const nav = useNavigate();
  const session = getSession();
  const [students, setStudents] = useState<Student[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (session?.role !== "admin") {
      nav("/login");
      return;
    }
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAll() {
    const [s, b, st] = await Promise.all([
      supabase.from("students").select("*").order("name"),
      supabase.from("bookings").select("*").order("slot_start_time", { ascending: false }),
      supabase.from("admin_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (s.data) setStudents(s.data as Student[]);
    if (b.data) setBookings(b.data as Booking[]);
    if (st.data) setSettings(st.data as Settings);
  }

  const studentMap = useMemo(() => {
    const m: Record<string, Student> = {};
    students.forEach((s) => (m[s.reg_no] = s));
    return m;
  }, [students]);

  // Monthly metrics
  const month = new Date().getMonth();
  const monthBookings = bookings.filter(
    (b) => b.actual_minutes && new Date(b.check_in_time!).getMonth() === month,
  );
  const meals = monthBookings.reduce(
    (a, b) => a + Math.ceil((b.actual_minutes ?? 0) / 30),
    0,
  );
  const gasRate = settings?.gas_rate ?? 10;
  const cleaningCharge = settings?.cleaning_charge ?? 200;
  const monthlyRevenue = meals * gasRate + students.length * cleaningCharge;
  const gasCost = meals * gasRate * 0.6; // est cost
  const netProfit = monthlyRevenue - gasCost;
  const recovered = settings ? TOTAL_INVESTMENT - settings.one_time_cost_remaining : 0;
  const recoveredPct = (recovered / TOTAL_INVESTMENT) * 100;

  const today = new Date();
  const todaysBookings = bookings.filter((b) => sameDay(new Date(b.slot_start_time), today));
  const cleanlinessReports = bookings.filter((b) => b.photo_url).slice(0, 10);

  // Per-student bills for current month
  const billRows = students.map((s) => {
    const sBookings = monthBookings.filter((b) => b.reg_no === s.reg_no);
    const totalMinutes = sBookings.reduce((a, b) => a + (b.actual_minutes ?? 0), 0);
    const sMeals = sBookings.reduce((a, b) => a + Math.ceil((b.actual_minutes ?? 0) / 30), 0);
    const gas = sMeals * gasRate;
    const total = gas + cleaningCharge;
    return { student: s, totalMinutes, gas, total };
  });

  async function applyStrike(b: Booking) {
    const s = studentMap[b.reg_no];
    if (!s) return;
    const newStrikes = s.penalty_strikes + 1;
    const update: Partial<Student> = { penalty_strikes: newStrikes };
    if (newStrikes >= 2) {
      const ban = new Date();
      ban.setDate(ban.getDate() + 7);
      update.ban_until_date = ban.toISOString();
    }
    await supabase.from("students").update(update).eq("reg_no", s.reg_no);
    await supabase.from("bookings").update({ no_show: true }).eq("id", b.id);
    toast.success(`Strike applied to ${s.name}${newStrikes >= 2 ? " — 1 week ban" : ""}.`);
    await loadAll();
  }

  async function deductDeposit(b: Booking) {
    const s = studentMap[b.reg_no];
    if (!s) return;
    await supabase
      .from("students")
      .update({ deposit_amount: Math.max(0, s.deposit_amount - 500) })
      .eq("reg_no", s.reg_no);
    toast.success(`PKR 500 deducted from ${s.name}'s deposit.`);
    await loadAll();
  }

  async function generateBills() {
    if (!settings) return;
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    for (const row of billRows) {
      await supabase.from("bills").upsert({
        reg_no: row.student.reg_no,
        month: monthKey,
        total_minutes: row.totalMinutes,
        gas_charge: row.gas,
        cleaning_charge: cleaningCharge,
        total_amount: row.total,
      }, { onConflict: "reg_no,month" });
    }
    // Update recovery
    const newRecovered = settings.total_recovered + monthlyRevenue;
    await supabase
      .from("admin_settings")
      .update({
        total_recovered: newRecovered,
        one_time_cost_remaining: Math.max(0, TOTAL_INVESTMENT - newRecovered),
      })
      .eq("id", 1);
    toast.success("Monthly bills generated and recovery updated!");
    await loadAll();
  }

  function exportCSV() {
    const header = "Reg No,Name,Total Minutes,Gas Charge,Cleaning,Total\n";
    const body = billRows
      .map(
        (r) =>
          `${r.student.reg_no},${r.student.name},${r.totalMinutes},${r.gas},${cleaningCharge},${r.total}`,
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bills-${today.toISOString().slice(0, 7)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function saveSettings() {
    if (!settings) return;
    setSavingSettings(true);
    await supabase
      .from("admin_settings")
      .update({
        gas_rate: settings.gas_rate,
        cleaning_charge: settings.cleaning_charge,
        one_time_cost_remaining: settings.one_time_cost_remaining,
        recovery_target_years: settings.recovery_target_years,
      })
      .eq("id", 1);
    setSavingSettings(false);
    toast.success("Settings saved.");
  }

  function logout() {
    clearSession();
    nav("/login");
  }

  if (!settings) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-card/80 backdrop-blur shadow-soft border-b sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
              <ShieldCheck className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Admin Console</div>
              <h1 className="text-lg font-bold">GIKI Shared Kitchen Manager</h1>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="rounded-full">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <main className="container py-6 space-y-6 flex-1">
        {/* KPI cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPI icon={<Users className="w-5 h-5" />} label="Total Students" value={String(students.length)} tone="primary" />
          <KPI icon={<TrendingUp className="w-5 h-5" />} label="Monthly Revenue" value={fmtPKR(monthlyRevenue)} tone="success" />
          <KPI icon={<Flame className="w-5 h-5" />} label="Gas Cost (est)" value={fmtPKR(gasCost)} tone="accent" />
          <KPI icon={<PiggyBank className="w-5 h-5" />} label="Net Profit" value={fmtPKR(netProfit)} tone="secondary" />
        </div>


        {/* Cost recovery */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>💰 One-time investment: PKR 10,00,000 (10 Lakh)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress value={recoveredPct} className="h-3" />
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <span><strong>Recovered:</strong> {fmtPKR(recovered)}</span>
              <span><strong>Remaining:</strong> {fmtPKR(settings.one_time_cost_remaining)}</span>
              <span className="text-muted-foreground">{recoveredPct.toFixed(1)}% complete</span>
            </div>
            <p className="text-sm text-muted-foreground">
              ⏱️ Estimated recovery: {settings.recovery_target_years} years ({Math.round(settings.recovery_target_years * 12)} months)
            </p>
          </CardContent>
        </Card>

        {/* Bookings + cleanliness */}
        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>📋 Today's Bookings & No-Shows</CardTitle>
            </CardHeader>
            <CardContent>
              {todaysBookings.length === 0 ? (
                <p className="text-sm text-muted-foreground">No bookings today yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Slot</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {todaysBookings.map((b) => {
                        const noShow =
                          !b.check_in_time && new Date(b.slot_end_time) < new Date();
                        return (
                          <TableRow key={b.id}>
                            <TableCell className="font-medium">
                              {studentMap[b.reg_no]?.name ?? b.reg_no}
                            </TableCell>
                            <TableCell className="text-sm">
                              {fmtTime(new Date(b.slot_start_time))}
                            </TableCell>
                            <TableCell>
                              {b.check_out_time ? (
                                <Badge>Done</Badge>
                              ) : b.check_in_time ? (
                                <Badge variant="secondary">Cooking</Badge>
                              ) : noShow ? (
                                <Badge variant="destructive">No-show</Badge>
                              ) : (
                                <Badge variant="outline">Pending</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {noShow && (
                                <Button size="sm" variant="outline" onClick={() => applyStrike(b)}>
                                  <AlertTriangle className="w-3 h-3 mr-1" /> Strike
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>🧼 Cleanliness Reports</CardTitle>
            </CardHeader>
            <CardContent>
              {cleanlinessReports.length === 0 ? (
                <p className="text-sm text-muted-foreground">No photos uploaded yet.</p>
              ) : (
                <ul className="space-y-3">
                  {cleanlinessReports.map((b) => (
                    <li key={b.id} className="flex items-center gap-3 p-2 bg-muted/50 rounded-lg">
                      {b.photo_url ? (
                        <img
                          src={b.photo_url}
                          alt="cleanup"
                          className="w-14 h-14 rounded-lg object-cover"
                        />
                      ) : (
                        <Camera className="w-10 h-10 text-muted-foreground" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {studentMap[b.reg_no]?.name ?? b.reg_no}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(b.check_out_time ?? b.slot_start_time).toLocaleString()}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => deductDeposit(b)}>
                        Deduct PKR 500
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Billing */}
        <Card className="shadow-card">
          <CardHeader className="flex-row items-center justify-between gap-3 flex-wrap space-y-0">
            <CardTitle>💵 Monthly Billing</CardTitle>
            <div className="flex gap-2">
              <Button onClick={generateBills}>
                <Mail className="w-4 h-4 mr-2" /> Generate Monthly Bills
              </Button>
              <Button variant="outline" onClick={exportCSV}>
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Reg No</TableHead>
                    <TableHead className="text-right">Total Minutes</TableHead>
                    <TableHead className="text-right">Gas Charge</TableHead>
                    <TableHead className="text-right">Total Bill</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {billRows.map((r) => (
                    <TableRow key={r.student.reg_no}>
                      <TableCell className="font-medium">{r.student.name}</TableCell>
                      <TableCell>{r.student.reg_no}</TableCell>
                      <TableCell className="text-right">{r.totalMinutes}</TableCell>
                      <TableCell className="text-right">{fmtPKR(r.gas)}</TableCell>
                      <TableCell className="text-right font-semibold">{fmtPKR(r.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>⚙️ Settings</CardTitle>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <Field label="Gas rate (PKR/meal)" value={settings.gas_rate} onChange={(v) => setSettings({ ...settings, gas_rate: v })} />
            <Field label="Cleaning charge per month (PKR)" value={settings.cleaning_charge} onChange={(v) => setSettings({ ...settings, cleaning_charge: v })} />
            <Field label="One-time cost remaining (PKR)" value={settings.one_time_cost_remaining} onChange={(v) => setSettings({ ...settings, one_time_cost_remaining: v })} />
            <Field label="Recovery target (years)" value={settings.recovery_target_years} step="0.1" onChange={(v) => setSettings({ ...settings, recovery_target_years: v })} />
            <div className="sm:col-span-2">
              <Button onClick={saveSettings} disabled={savingSettings}>
                <Save className="w-4 h-4 mr-2" /> {savingSettings ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

const KPI = ({
  icon, label, value, tone,
}: { icon: React.ReactNode; label: string; value: string; tone: "primary" | "success" | "accent" | "secondary" }) => {
  const tones: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/15 text-success",
    accent: "bg-accent/20 text-accent-foreground",
    secondary: "bg-secondary/30 text-secondary-foreground",
  };
  return (
    <Card className="shadow-card">
      <CardContent className="p-5">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tones[tone]}`}>{icon}</div>
        <div className="text-sm text-muted-foreground mt-3">{label}</div>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
};

const Field = ({
  label, value, onChange, step,
}: { label: string; value: number; onChange: (v: number) => void; step?: string }) => (
  <div>
    <Label>{label}</Label>
    <Input
      type="number"
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </div>
);

export default AdminDashboard;
