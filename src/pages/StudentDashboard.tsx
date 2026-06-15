import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import {
  ChefHat,
  LogOut,
  Coffee,
  Utensils,
  Camera,
  Clock,
  PartyPopper,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { clearSession, getSession } from "@/lib/session";
import {
  fmtPKR,
  fmtTime,
  generateSlots,
  sameDay,
  savingsPerMeal,
  SlotTemplate,
} from "@/lib/kitchen";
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

const StudentDashboard = () => {
  const nav = useNavigate();
  const session = getSession();
  const [student, setStudent] = useState<Student | null>(null);
  const [allStudents, setAllStudents] = useState<Record<string, Student>>({});
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [duration, setDuration] = useState<30 | 60>(30);
  const [gasRate, setGasRate] = useState(10);
  const [now, setNow] = useState(new Date());
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [activeForPhoto, setActiveForPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (session?.role !== "student") {
      nav("/login");
      return;
    }
    void loadAll();
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadAll() {
    if (session?.role !== "student") return;
    const [me, all, bks, settings] = await Promise.all([
      supabase.from("students").select("*").eq("reg_no", session.reg_no).maybeSingle(),
      supabase.from("students").select("*"),
      supabase
        .from("bookings")
        .select("*")
        .gte("slot_end_time", new Date(Date.now() - 24 * 3600_000).toISOString())
        .order("slot_start_time"),
      supabase.from("admin_settings").select("gas_rate").eq("id", 1).maybeSingle(),
    ]);
    if (me.data) setStudent(me.data as Student);
    if (all.data) {
      const map: Record<string, Student> = {};
      (all.data as Student[]).forEach((s) => (map[s.reg_no] = s));
      setAllStudents(map);
    }
    if (bks.data) setBookings(bks.data as Booking[]);
    if (settings.data) setGasRate(settings.data.gas_rate);
  }

  const today = new Date();
  const slots = useMemo(() => generateSlots(today, duration), [duration, today.toDateString()]);

  const myActive = useMemo(() => {
    if (!student) return null;
    return bookings.find(
      (b) =>
        b.reg_no === student.reg_no &&
        new Date(b.slot_start_time) <= now &&
        new Date(b.slot_end_time) > now &&
        !b.check_out_time,
    );
  }, [bookings, student, now]);

  const isBanned = student?.ban_until_date && new Date(student.ban_until_date) > now;

  function getBookingForSlot(slot: SlotTemplate) {
    return bookings.find(
      (b) =>
        new Date(b.slot_start_time).getTime() === slot.start.getTime() &&
        b.slot_duration === slot.duration,
    );
  }

  async function bookSlot(slot: SlotTemplate) {
    if (!student) return;
    if (isBanned) {
      toast.error("You are banned from booking until " + new Date(student!.ban_until_date!).toLocaleDateString());
      return;
    }
    // Already have a future booking?
    const existing = bookings.find(
      (b) => b.reg_no === student.reg_no && new Date(b.slot_end_time) > now && !b.check_out_time,
    );
    if (existing) {
      toast.error("You already have an active or upcoming booking. Finish it first.");
      return;
    }
    const { error } = await supabase.from("bookings").insert({
      reg_no: student.reg_no,
      slot_start_time: slot.start.toISOString(),
      slot_end_time: slot.end.toISOString(),
      slot_duration: slot.duration,
    });
    if (error) {
      toast.error("Could not book — slot may already be taken.");
    } else {
      toast.success(`Slot booked for ${fmtTime(slot.start)}!`);
      await loadAll();
    }
  }

  async function checkIn(b: Booking) {
    const start = new Date(b.slot_start_time);
    const diffMin = (now.getTime() - start.getTime()) / 60_000;
    if (diffMin > 5) {
      toast.warning("Late check-in! No-show window passed.");
    }
    await supabase.from("bookings").update({ check_in_time: new Date().toISOString() }).eq("id", b.id);
    toast.success("Checked in. Happy cooking! 🍳");
    await loadAll();
  }

  async function checkOut(b: Booking) {
    const checkInT = new Date(b.check_in_time!);
    const minutes = Math.max(1, Math.round((Date.now() - checkInT.getTime()) / 60_000));
    await supabase
      .from("bookings")
      .update({ check_out_time: new Date().toISOString(), actual_minutes: minutes })
      .eq("id", b.id);
    confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 } });
    toast.success("✓ Thanks for keeping the kitchen clean!", { duration: 5000 });
    setActiveForPhoto(b.id);
    await loadAll();
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeForPhoto || !student) return;
    const path = `${student.reg_no}/${activeForPhoto}-${Date.now()}.jpg`;
    const { error: upErr } = await supabase.storage.from("cleanup-photos").upload(path, file);
    if (upErr) {
      toast.error("Photo upload failed: " + upErr.message);
      return;
    }
    const { data: pub } = supabase.storage.from("cleanup-photos").getPublicUrl(path);
    await supabase
      .from("bookings")
      .update({ photo_url: pub.publicUrl, is_cleaned: true })
      .eq("id", activeForPhoto);
    toast.success("Photo uploaded — deposit protected! 🧼");
    setActiveForPhoto(null);
    await loadAll();
  }

  // Weekly chart data
  const weekData = useMemo(() => {
    const days: { day: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const total = bookings
        .filter(
          (b) =>
            b.reg_no === student?.reg_no &&
            b.actual_minutes &&
            sameDay(new Date(b.check_in_time!), d),
        )
        .reduce((a, b) => a + (b.actual_minutes ?? 0), 0);
      days.push({ day: d.toLocaleDateString([], { weekday: "short" }), minutes: total });
    }
    return days;
  }, [bookings, student]);

  const monthMinutes = useMemo(() => {
    const m = new Date().getMonth();
    return bookings
      .filter(
        (b) =>
          b.reg_no === student?.reg_no &&
          b.actual_minutes &&
          new Date(b.check_in_time!).getMonth() === m,
      )
      .reduce((a, b) => a + (b.actual_minutes ?? 0), 0);
  }, [bookings, student]);

  const monthMeals = Math.ceil(monthMinutes / 30);
  const estimatedBill = monthMeals * gasRate + 200;

  // Leaderboard (top chefs by minutes this week)
  const leaderboard = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    const tally: Record<string, number> = {};
    bookings.forEach((b) => {
      if (b.actual_minutes && new Date(b.check_in_time!) >= start) {
        tally[b.reg_no] = (tally[b.reg_no] ?? 0) + b.actual_minutes;
      }
    });
    return Object.entries(tally)
      .map(([reg, mins]) => ({ reg, mins, name: allStudents[reg]?.name ?? reg }))
      .sort((a, b) => b.mins - a.mins)
      .slice(0, 5);
  }, [bookings, allStudents]);

  function logout() {
    clearSession();
    nav("/login");
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading your kitchen...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">

      {/* Header */}
      <header className="bg-card/80 backdrop-blur shadow-soft border-b sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
              <ChefHat className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">{student.floor} Floor · {student.reg_no}</div>
              <h1 className="text-lg font-bold">Hello {student.name}! 🍳 Ready to cook?</h1>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="rounded-full">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </header>

      <main className="container py-6 space-y-6 flex-1">
        {/* KPI cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="glass border-0 shadow-card lift">
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Deposit</div>
              <div className="text-2xl font-bold text-primary mt-1">{fmtPKR(student.deposit_amount)}</div>
            </CardContent>
          </Card>
          <Card className="glass border-0 shadow-card lift">
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Strikes</div>
              <div className="text-2xl font-bold mt-1">
                <span className={student.penalty_strikes >= 2 ? "text-destructive" : "text-foreground"}>
                  {student.penalty_strikes}
                </span>
                <span className="text-muted-foreground text-base">/2</span>
              </div>
            </CardContent>
          </Card>
          <Card className="glass border-0 shadow-card lift">
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Status</div>
              <Badge
                className="mt-2"
                variant={isBanned ? "destructive" : "default"}
              >
                {isBanned ? "Banned" : "Active"}
              </Badge>
            </CardContent>
          </Card>
        </div>

        {/* Active slot */}
        {myActive && (
          <Card className="shadow-card border-2 border-primary/30 animate-float-up">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Your active slot · {fmtTime(new Date(myActive.slot_start_time))} – {fmtTime(new Date(myActive.slot_end_time))}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!myActive.check_in_time ? (
                <div className="text-center space-y-3">
                  <Button
                    size="lg"
                    onClick={() => checkIn(myActive)}
                    className="btn-gradient rounded-full h-24 w-24 mx-auto animate-pulse-ring text-base font-bold border-0"
                  >
                    CHECK IN
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Time remaining: {Math.max(0, Math.round((new Date(myActive.slot_end_time).getTime() - now.getTime()) / 60_000))} min
                  </p>
                </div>
              ) : !myActive.check_out_time ? (
                <div className="text-center space-y-3">
                  <Button
                    size="lg"
                    variant="destructive"
                    onClick={() => checkOut(myActive)}
                    className="rounded-full h-20 w-20 mx-auto text-base font-bold"
                  >
                    CHECK OUT
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Cooking since {fmtTime(new Date(myActive.check_in_time))}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        )}

        {/* Photo upload prompt after checkout */}
        {activeForPhoto && (
          <Card className="border-2 border-accent shadow-card animate-float-up">
            <CardContent className="p-5 text-center space-y-3">
              <PartyPopper className="w-10 h-10 text-accent mx-auto" />
              <h3 className="text-lg font-bold">Last step: photo proof of clean kitchen 📸</h3>
              <p className="text-sm text-muted-foreground">Protects your deposit.</p>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={handlePhotoUpload}
              />
              <Button onClick={() => photoInputRef.current?.click()}>
                <Camera className="w-4 h-4 mr-2" /> Upload Photo
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Booking grid */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>📅 Book Your Kitchen Slot — Open 24/7</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Regular slot length:</span>
              <Tabs value={String(duration)} onValueChange={(v) => setDuration(Number(v) as 30 | 60)}>
                <TabsList>
                  <TabsTrigger value="30">30 min (quick)</TabsTrigger>
                  <TabsTrigger value="60">60 min (elaborate)</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <SlotSection
              title="🍳 Breakfast Slot (30 min)"
              icon={<Coffee className="w-4 h-4" />}
              slots={slots.filter((s) => s.kind === "breakfast")}
              now={now}
              myReg={student.reg_no}
              allStudents={allStudents}
              getBooking={getBookingForSlot}
              onBook={bookSlot}
            />
            <SlotSection
              title="🍽️ Regular Slots (11:00 AM – 6:00 AM next day)"
              icon={<Utensils className="w-4 h-4" />}
              slots={slots.filter((s) => s.kind === "regular")}
              now={now}
              myReg={student.reg_no}
              allStudents={allStudents}
              getBooking={getBookingForSlot}
              onBook={bookSlot}
            />

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm pt-2">
              <Rule>⏰ Check-in within 5 minutes of slot start</Rule>
              <Rule>🧼 Clean your workspace AND take a photo</Rule>
              <Rule>📸 Photo proof protects your deposit</Rule>
              <Rule>🚫 2 no-shows = 1 week ban</Rule>
            </div>
          </CardContent>
        </Card>

        {/* Usage + leaderboard */}
        <div className="grid lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 shadow-card">
            <CardHeader>
              <CardTitle>📊 My Usage This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <ChartTooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 12,
                      }}
                    />
                    <Bar dataKey="minutes" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 bg-primary/10 rounded-2xl p-4">
                <div className="text-xs text-muted-foreground">Estimated bill this month</div>
                <div className="text-2xl font-bold text-primary">{fmtPKR(estimatedBill)}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-secondary" /> Top Chefs (week)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {leaderboard.length === 0 ? (
                <p className="text-sm text-muted-foreground">No cooking yet this week. Be the first! 🍳</p>
              ) : (
                <ol className="space-y-2">
                  {leaderboard.map((c, i) => (
                    <li key={c.reg} className="flex items-center justify-between p-2 rounded-lg bg-muted/60">
                      <span className="font-medium">
                        {["🥇", "🥈", "🥉", "4️⃣", "5️⃣"][i]} {c.name}
                      </span>
                      <span className="text-sm text-muted-foreground">{c.mins} min</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

const Rule = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-muted/60 rounded-lg p-3">{children}</div>
);

interface SectionProps {
  title: string;
  icon: React.ReactNode;
  slots: SlotTemplate[];
  now: Date;
  myReg: string;
  allStudents: Record<string, Student>;
  getBooking: (s: SlotTemplate) => Booking | undefined;
  onBook: (s: SlotTemplate) => void;
}

const SlotSection = ({ title, icon, slots, now, myReg, allStudents, getBooking, onBook }: SectionProps) => (
  <div>
    <h3 className="font-semibold flex items-center gap-2 mb-2">{icon}{title}</h3>
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
      {slots.map((s) => {
        const b = getBooking(s);
        const isPast = s.end < now;
        const isMine = b?.reg_no === myReg;
        let bg = "bg-[#D1FAE5] hover:bg-[#A7F3D0] border-[#6EE7B7]/60 text-emerald-900";
        let label: React.ReactNode = "BOOK";
        let disabled = isPast;
        if (isPast) {
          bg = "bg-muted text-muted-foreground border-border";
          label = "Past";
        } else if (isMine) {
          bg = "bg-[#F3E8FF] border-primary/40 text-primary";
          label = `Your slot · check-in at ${fmtTime(s.start)}`;
          disabled = true;
        } else if (b) {
          bg = "bg-[#FEF3C7] border-amber-300 text-amber-900";
          label = `Booked · ${allStudents[b.reg_no]?.name?.split(" ")[0] ?? b.reg_no}`;
          disabled = true;
        }
        return (
          <button
            key={s.start.toISOString() + s.duration}
            onClick={() => onBook(s)}
            disabled={disabled}
            className={`text-left rounded-xl border p-2 transition ${bg} disabled:cursor-not-allowed`}
          >
            <div className="text-xs font-semibold">{fmtTime(s.start)}</div>
            <div className="text-[10px] opacity-80">{s.duration} min</div>
            <div className="text-[11px] mt-1 leading-tight">{label}</div>
          </button>
        );
      })}
    </div>
  </div>
);

export default StudentDashboard;
