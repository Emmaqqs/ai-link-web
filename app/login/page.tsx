"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight, Mail, Lock, Eye, EyeOff, HelpCircle, CheckCircle2 } from "lucide-react";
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
    const [emailNoticeSent, setEmailNoticeSent] = useState(false);
    const router = useRouter();
    const authRedirectTo =
        process.env.NEXT_PUBLIC_SITE_URL ||
        (typeof window !== "undefined" ? window.location.origin : undefined);

    const getErrorMessage = (error: unknown) => {
        if (error instanceof Error && error.message) return error.message;
        return "Ocurrió un error al intentar acceder.";
    };

    const handleResendConfirmation = async () => {
        if (!email) {
            setError("Primero escribe tu correo para reenviar la validación.");
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const { error: resendError } = await supabase.auth.resend({
                type: "signup",
                email,
                options: {
                    emailRedirectTo: authRedirectTo,
                },
            });
            if (resendError) throw resendError;

            toast.success("Correo reenviado", {
                description: "Te enviamos otro email de validación. Revisa bandeja, spam y promociones.",
                duration: 6000,
            });
            setEmailNoticeSent(true);
        } catch (err: unknown) {
            let message = getErrorMessage(err);
            if (message.includes("For security purposes")) {
                message = "Espera un momento e intenta reenviar nuevamente.";
            }
            setError(message);
        } finally {
            setLoading(false);
        }
    };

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
                    options: {
                        emailRedirectTo: authRedirectTo,
                    },
                });
                if (signUpError) throw signUpError;
                toast.success("¡Cuenta creada!", {
                    description: "Te llegará un email de validación. Debes abrirlo para activar tu cuenta.",
                    duration: 6000,
                });
                setEmailNoticeSent(true);
                setIsSignUp(false);
            } else {
                // Log In
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (signInError) throw signInError;

                // Ensure redirect works
                router.push("/dashboard");
            }
        } catch (err: unknown) {
            // Translate common errors to friendly Spanish
            let message = getErrorMessage(err);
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

    const tutorialSteps = isSignUp
        ? [
            "Escribe tu correo y crea una contraseña.",
            "Pulsa CREAR MI CUENTA.",
            "Abre el email de validación que te llegará a ese correo.",
            "Después vuelve aquí e inicia sesión.",
        ]
        : [
            "Escribe el correo con el que te registraste.",
            "Escribe tu contraseña.",
            "Pulsa ENTRAR para ir al panel de tu tienda.",
        ];

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col items-center justify-center relative overflow-hidden px-4">

            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-[20%] left-[10%] w-[50%] h-[50%] rounded-full bg-brand/20 blur-[120px]" />
                <div className="absolute bottom-[20%] right-[10%] w-[50%] h-[50%] rounded-full bg-marketing/10 blur-[120px]" />
            </div>

            <Link
                href="/"
                className="absolute top-6 left-6 z-20 flex items-center gap-2 text-gray-500 dark:text-white/55 hover:text-gray-900 dark:hover:text-white transition-colors text-sm"
            >
                <ArrowRight className="w-4 h-4 rotate-180" />
                Volver al inicio
            </Link>

            <div className="absolute top-6 right-6 z-20">
                <ThemeToggle />
            </div>

            <div className="relative z-10 w-full max-w-md p-8  dark:bg-white/[0.02] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl">
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-6">
                        <Brand variant="icon" size={64} href={null} />
                    </div>
                    <h2 className="text-3xl font-bold tracking-tight mb-2">
                        {isSignUp ? "Crea tu cuenta gratis" : "Bienvenido de nuevo"}
                    </h2>
                    <p className="text-gray-500 dark:text-white/60 text-sm leading-relaxed">
                        {isSignUp
                            ? "Sólo necesitas tu correo. Sin tarjetas, sin instalaciones."
                            : "Entra para subir productos y ver tus ventas."
                        }
                    </p>
                </div>

                <div className="mb-6 space-y-4">
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                        <button
                            type="button"
                            onClick={() => { setIsSignUp(false); setError(null); }}
                            className={`rounded-lg py-2.5 text-sm font-semibold transition-all ${!isSignUp ? "bg-brand text-black" : "text-gray-600 dark:text-white/70 hover:text-gray-900 dark:hover:text-white"}`}
                        >
                            Ya tengo cuenta
                        </button>
                        <button
                            type="button"
                            onClick={() => { setIsSignUp(true); setError(null); }}
                            className={`rounded-lg py-2.5 text-sm font-semibold transition-all ${isSignUp ? "bg-brand text-black" : "text-gray-600 dark:text-white/70 hover:text-gray-900 dark:hover:text-white"}`}
                        >
                            Quiero registrarme
                        </button>
                    </div>

                    <div className="rounded-2xl border border-brand/25 bg-brand/5 p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <HelpCircle className="w-4 h-4 text-brand" />
                            <p className="text-sm font-bold text-foreground">Guía rápida (1 minuto)</p>
                        </div>
                        <ul className="space-y-2">
                            {tutorialSteps.map((step, index) => (
                                <li key={step} className="flex items-start gap-2 text-sm text-gray-700 dark:text-white/80 leading-relaxed">
                                    <CheckCircle2 className="w-4 h-4 text-brand mt-0.5 shrink-0" />
                                    <span>Paso {index + 1}: {step}</span>
                                </li>
                            ))}
                        </ul>
                        {(isSignUp || emailNoticeSent) && (
                            <div className="mt-3 p-3 rounded-xl bg-background/60 border border-gray-200 dark:border-white/10">
                                <p className="text-xs text-gray-600 dark:text-white/75 leading-relaxed">
                                    Importante: te enviaremos un correo a tu dirección para validar tu cuenta. Si no aparece en 2 minutos, revisa spam o promociones.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                <form onSubmit={handleAuth} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-600 dark:text-white/70 mb-2">Correo electrónico</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/40" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-background/60 border border-gray-200 dark:border-white/10 rounded-xl py-4 pl-11 pr-4 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-gray-400 dark:text-white/30 font-medium"
                                placeholder="tu@correo.com"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-600 dark:text-white/70 mb-2">Contraseña</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-white/40" />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-background/60 border border-gray-200 dark:border-white/10 rounded-xl py-4 pl-11 pr-12 text-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-gray-400 dark:text-white/30 font-medium"
                                placeholder="Mínimo 6 caracteres"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-white/40 hover:text-gray-600 dark:text-white/70 transition-colors"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {isSignUp && (
                            <p className="text-xs text-gray-500 dark:text-white/40 mt-2 pl-1">Usa al menos 6 caracteres con letras y números</p>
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
                    {(isSignUp || emailNoticeSent) && (
                        <button
                            type="button"
                            onClick={handleResendConfirmation}
                            disabled={loading}
                            className="w-full rounded-xl border border-brand/30 bg-brand/10 py-3 text-sm font-semibold text-foreground hover:bg-brand/15 transition-colors disabled:opacity-60"
                        >
                            No me llegó el correo, reenviar validación
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
