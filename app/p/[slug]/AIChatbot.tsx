"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, Send, Sparkles, Loader2, Bot } from "lucide-react";

// NOTE: framer-motion removed — replaced with CSS transitions defined below.
// This eliminates ~120KB from the initial JS bundle for public product pages.

interface ProductMetadata {
    nombre_producto?: string;
    flash_sale_active?: boolean;
    flash_sale_price?: number;
    flash_sale_discount?: number;
    flash_sale_expires_at?: string;
    brand_color?: string;
    categoria?: string;
    colors?: string[];
    detected_colors?: string[];
    descripcion?: string;
}

interface Message {
    role: "user" | "bot";
    content: string;
}

interface AIChatbotProps {
    productName: string;
    metadata: ProductMetadata;
    brandColor: string;
    businessContext?: string;
}

export default function AIChatbot({ productName, metadata, brandColor, businessContext }: AIChatbotProps) {
    const [isOpen, setIsOpen] = useState(false);
    // Separate "mounted" state so the panel stays in the DOM during exit animation.
    const [isMounted, setIsMounted] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [fabReady, setFabReady] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // FAB entrance animation — delay slightly so it doesn't compete with LCP
    useEffect(() => {
        const t = setTimeout(() => setFabReady(true), 400);
        return () => clearTimeout(t);
    }, []);

    // Auto-scroll messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const openChat = useCallback(() => {
        setIsMounted(true);
        // Small rAF delay lets the browser paint the element before applying
        // the "open" class so the CSS transition fires correctly.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsOpen(true));
        });
    }, []);

    const closeChat = useCallback(() => {
        setIsOpen(false);
        // Wait for CSS exit transition (300ms) before unmounting
        setTimeout(() => setIsMounted(false), 320);
    }, []);

    const handleSend = async () => {
        const userMsg = input.trim();
        if (!userMsg || isTyping) return;

        const updatedMessages: Message[] = [...messages, { role: "user", content: userMsg }];
        setMessages(updatedMessages);
        setInput("");
        setIsTyping(true);

        try {
            const res = await fetch("/api/chatbot", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: userMsg,
                    productName,
                    metadata,
                    businessContext,
                    conversationHistory: messages,
                }),
            });

            const data = await res.json();
            const reply = data.reply || "Lo siento, no pude procesar tu consulta. Intenta contactar al vendedor por WhatsApp.";
            setMessages([...updatedMessages, { role: "bot", content: reply }]);
        } catch {
            setMessages([...updatedMessages, { role: "bot", content: "Error de conexión. Por favor, contacta al vendedor directamente por WhatsApp." }]);
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <>
            {/* FAB — CSS scale-in, no framer-motion */}
            <button
                onClick={openChat}
                aria-label="Abrir asistente de compra"
                className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center z-50 border border-white/20 overflow-hidden
                           transition-[transform,opacity] duration-300 ease-out hover:scale-110 active:scale-95"
                style={{
                    backgroundColor: brandColor,
                    opacity: fabReady ? 1 : 0,
                    transform: fabReady ? "scale(1)" : "scale(0)",
                }}
            >
                <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />
                <MessageCircle className="w-6 h-6 text-white relative z-10" />
            </button>

            {/* Chat panel — mounted/unmounted for a11y, CSS transition for animation */}
            {isMounted && (
                <div
                    role="dialog"
                    aria-label="Asistente de compra"
                    aria-modal="true"
                    className="fixed bottom-24 right-6 w-[350px] max-w-[calc(100vw-3rem)] h-[500px] max-h-[70vh]
                               bg-[#0A0A0A] border border-white/10 rounded-[32px] shadow-2xl flex flex-col z-50
                               overflow-hidden backdrop-blur-xl
                               transition-[transform,opacity] duration-300 ease-out"
                    style={{
                        opacity: isOpen ? 1 : 0,
                        transform: isOpen
                            ? "translateY(0) scale(1)"
                            : "translateY(48px) scale(0.92)",
                        pointerEvents: isOpen ? "auto" : "none",
                    }}
                >
                    {/* Header */}
                    <div className="p-4 border-b border-white/5 flex items-center justify-between" style={{ borderTop: `4px solid ${brandColor}` }}>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${brandColor}20`, color: brandColor }}>
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-white tracking-tight">Asistente de Compra</h4>
                                <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1">
                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Disponible ahora
                                </span>
                            </div>
                        </div>
                        <button onClick={closeChat} aria-label="Cerrar chat" className="p-2 hover:bg-white/5 rounded-xl transition-colors">
                            <X className="w-5 h-5 text-white/40" />
                        </button>
                    </div>

                    {/* Messages */}
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                        {messages.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center text-white/20">
                                    <Bot className="w-6 h-6" />
                                </div>
                                <p className="text-sm text-white/30">¡Hola! 👋 Pregúntame lo que quieras sobre este producto. Estoy aquí para ayudarte.</p>
                                <div className="flex flex-wrap justify-center gap-2">
                                    {["¿Cuánto cuesta?", "¿De qué colores hay?", "¿Cómo lo compro?", "¿Es confiable?"].map(hint => (
                                        <button
                                            key={hint}
                                            onClick={() => setInput(hint)}
                                            className="text-[10px] bg-white/5 hover:bg-white/10 text-white/60 px-3 py-2 rounded-full border border-white/5 transition-colors"
                                        >
                                            {hint}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                                    m.role === "user"
                                        ? "bg-white text-black font-medium"
                                        : "bg-[#1A1A1A] text-white/90 border border-white/5"
                                }`}>
                                    {m.content}
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-[#1A1A1A] p-3 rounded-2xl flex gap-1 items-center">
                                    <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                    <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                    <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="p-4 border-t border-white/5">
                        <form
                            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                            className="relative flex items-center"
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Escribe tu pregunta..."
                                className="w-full bg-[#121212] border border-white/10 rounded-2xl py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-white/20 placeholder:text-white/30"
                            />
                            <button
                                type="submit"
                                disabled={isTyping || !input.trim()}
                                className="absolute right-2 p-2 bg-white text-black rounded-xl hover:scale-105 transition-transform disabled:opacity-40"
                            >
                                {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </form>
                        <p className="text-[9px] text-center text-white/20 mt-3 font-medium">Respuestas generadas por IA · AI-Link</p>
                    </div>
                </div>
            )}
        </>
    );
}
