"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, ArrowRight, Mail, Lock, Eye, EyeOff } from "lucide-react";
import Link from "next/link";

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
                alert("¡Cuenta creada! Revisa tu correo o inicia sesión para continuar.");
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
        <div className="min-h-screen bg-black text-white font-sans flex flex-col items-center justify-center relative overflow-hidden px-4">

            {/* Background Gradients */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-[20%] left-[10%] w-[50%] h-[50%] rounded-full bg-brand/20 blur-[120px]" />
                <div className="absolute bottom-[20%] right-[10%] w-[50%] h-[50%] rounded-full bg-marketing/10 blur-[120px]" />
            </div>

            {/* Back to home */}
            <Link 
                href="/" 
                className="absolute top-6 left-6 z-20 flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm"
            >
                <ArrowRight className="w-4 h-4 rotate-180" />
                Volver al inicio
            </Link>

            <div className="relative z-10 w-full max-w-md p-8 bg-white/[0.02] border border-white/10 rounded-3xl backdrop-blur-md shadow-2xl">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-brand/10 border border-brand/20 mb-6 shadow-2xl shadow-brand/20">
                        <Sparkles className="w-8 h-8 text-brand" />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
                        {isSignUp ? "Crea tu cuenta" : "¡Hola de nuevo! 👋"}
                    </h2>
                    <p className="text-white/50 text-sm">
                        {isSignUp 
                            ? "Es gratis. Solo necesitas un correo y una contraseña." 
                            : "Entra a tu panel para seguir creando productos increíbles."
                        }
                    </p>
                </div>

                <form onSubmit={handleAuth} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-white/60 mb-2">Correo electrónico</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 pl-11 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-white/20 font-medium"
                                placeholder="tu@correo.com"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-white/60 mb-2">Contraseña</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl py-4 pl-11 pr-12 text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-white/20 font-medium"
                                placeholder="Mínimo 6 caracteres"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {isSignUp && (
                            <p className="text-xs text-white/30 mt-2 pl-1">Usa al menos 6 caracteres con letras y números</p>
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
                        className="text-sm text-white/40 hover:text-white/80 transition-colors"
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
