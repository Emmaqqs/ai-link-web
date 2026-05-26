"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight, Mail, Lock, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Brand } from "@/components/Brand";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isSignUp, setIsSignUp] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const router = useRouter();

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isSignUp) {
                // Sign Up
                const { error: signUpError } = await supabase.auth.signUp({
                    email,
                    password,
                });
                if (signUpError) throw signUpError;
                toast.success("¡Cuenta creada!", {
                    description: "Revisa tu correo para confirmar y luego inicia sesión.",
                    duration: 6000,
                });
                setIsSignUp(false);
            } else {
                // Log In
                const { data, error: signInError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (signInError) throw signInError;

                // Ensure redirect works
                router.push("/dashboard");
            }
        } catch (err: any) {
            // Translate common errors to friendly Spanish
            let message = err.message || "Ocurrió un error al intentar acceder.";
            if (message.includes("Invalid login credentials")) {
                message = "El correo o la contraseña no son correctos. Intenta de nuevo.";
            } else if (message.includes("Email not confirmed")) {
                message = "Necesitas confirmar tu correo electrónico. Revisa tu bandeja de entrada.";
            } else if (message.includes("User already registered")) {
                message = "Este correo ya tiene una cuenta. Intenta iniciar sesión.";
            }
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col items-center justify-center relative overflow-hidden px-4">

            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-[20%] left-[10%] w-[50%] h-[50%] rounded-full bg-brand/20 blur-[120px]" />
                <div className="absolute bottom-[20%] right-[10%] w-[50%] h-[50%] rounded-full bg-marketing/10 blur-[120px]" />
            </div>

            <Link
                href="/"
                className="absolute top-6 left-6 z-20 flex items-center gap-2 text-foreground/55 hover:text-foreground transition-colors text-sm"
            >
                <ArrowRight className="w-4 h-4 rotate-180" />
                Volver al inicio
            </Link>

            <div className="absolute top-6 right-6 z-20">
                <ThemeToggle />
            </div>

            <div className="relative z-10 w-full max-w-md p-8 bg-foreground/[0.02] border border-foreground/10 rounded-3xl shadow-2xl">
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-6">
                        <Brand variant="icon" size={64} href={null} />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2">
                        {isSignUp ? "Crea tu cuenta gratis" : "Bienvenido de nuevo"}
                    </h2>
                    <p className="text-foreground/60 text-sm leading-relaxed">
                        {isSignUp
                            ? "Sólo necesitas tu correo. Sin tarjetas, sin instalaciones."
                            : "Entra para subir productos y ver tus ventas."
                        }
                    </p>
                </div>

                <form onSubmit={handleAuth} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-foreground/70 mb-2">Correo electrónico</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-background/60 border border-foreground/10 rounded-xl py-4 pl-11 pr-4 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-foreground/30 font-medium"
                                placeholder="tu@correo.com"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-foreground/70 mb-2">Contraseña</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-background/60 border border-foreground/10 rounded-xl py-4 pl-11 pr-12 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-foreground/30 font-medium"
                                placeholder="Mínimo 6 caracteres"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground/70 transition-colors"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {isSignUp && (
                            <p className="text-xs text-foreground/40 mt-2 pl-1">Usa al menos 6 caracteres con letras y números</p>
                        )}
                    </div>

                    {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center leading-relaxed">
                            ⚠️ {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="marketing-button-primary w-full py-4 text-lg"
                    >
                        {loading ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                            <>
                                {isSignUp ? "CREAR MI CUENTA" : "ENTRAR"}
                                <ArrowRight className="w-5 h-5" />
                            </>
                        )}
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <button
                        onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
                        className="text-sm text-foreground/55 hover:text-foreground/90 transition-colors"
                    >
                        {isSignUp 
                            ? "¿Ya tienes cuenta? Entra aquí" 
                            : "¿Primera vez aquí? Crea una cuenta gratis"
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}
