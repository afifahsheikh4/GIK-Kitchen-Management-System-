import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChefHat, ShieldCheck, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { setSession } from "@/lib/session";

const ADMIN_PASSWORD = "gikiadmin2026";

const Login = () => {
  const nav = useNavigate();
  const [regNo, setRegNo] = useState("");
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [loading, setLoading] = useState(false);

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regNo.trim()) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("students")
      .select("reg_no, name")
      .eq("reg_no", regNo.trim())
      .maybeSingle();
    setLoading(false);
    if (error || !data) {
      toast.error("Reg No not found. Try a demo account like 2025066.");
      return;
    }
    setSession({ role: "student", reg_no: data.reg_no });
    toast.success(`Welcome back, ${data.name}!`);
    nav("/student");
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser.trim().toUpperCase() !== "ADMIN" || adminPass !== ADMIN_PASSWORD) {
      toast.error("Invalid admin credentials.");
      return;
    }
    setSession({ role: "admin" });
    toast.success("Welcome, Admin!");
    nav("/admin");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Gradient border wrapper */}
        <div className="rounded-[28px] p-[2px] bg-gradient-primary shadow-card">
          <Card className="glass border-0 rounded-[26px]">
            <CardContent className="p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
                  <ChefHat className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  GIKI Shared Kitchen 🍳
                </h1>
                <p className="text-sm text-muted-foreground">Sign in to book your slot</p>
              </div>

              <Tabs defaultValue="student">
                <TabsList className="grid grid-cols-2 w-full rounded-xl">
                  <TabsTrigger value="student" className="rounded-lg">
                    <ChefHat className="w-4 h-4 mr-2" /> Student
                  </TabsTrigger>
                  <TabsTrigger value="admin" className="rounded-lg">
                    <ShieldCheck className="w-4 h-4 mr-2" /> Admin
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="student" className="space-y-4 pt-4">
                  <form onSubmit={handleStudentLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg">Registration Number</Label>
                      <Input
                        id="reg"
                        placeholder="e.g. 2025066"
                        value={regNo}
                        onChange={(e) => setRegNo(e.target.value)}
                        autoFocus
                        className="rounded-xl h-11"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full btn-gradient rounded-xl h-11 font-semibold"
                      size="lg"
                      disabled={loading}
                    >
                      <Search className="w-4 h-4 mr-2" />
                      {loading ? "Checking..." : "Enter Kitchen"}
                    </Button>
                  </form>
                  <p className="text-xs text-center text-muted-foreground">
                    Demo accounts: 2025066 · 2025876 · 2025378 · 2025122 · 2025744
                  </p>
                </TabsContent>

                <TabsContent value="admin" className="space-y-4 pt-4">
                  <form onSubmit={handleAdminLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="user">Username</Label>
                      <Input
                        id="user"
                        placeholder="ADMIN"
                        value={adminUser}
                        onChange={(e) => setAdminUser(e.target.value)}
                        className="rounded-xl h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pass">Password</Label>
                      <Input
                        id="pass"
                        type="password"
                        value={adminPass}
                        onChange={(e) => setAdminPass(e.target.value)}
                        className="rounded-xl h-11"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full btn-gradient rounded-xl h-11 font-semibold"
                      size="lg"
                    >
                      <Search className="w-4 h-4 mr-2" /> Enter Kitchen
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Login;
