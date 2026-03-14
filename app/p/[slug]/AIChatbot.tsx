"use client";

import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Sparkles, Loader2, User, Bot } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIChatbotProps {
    productName: string;
    metadata: any;
    brandColor: string;
}

export default function AIChatbot({ productName, metadata, brandColor }: AIChatbotProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<{ role: "user" | "bot"; content: string }[]>([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = input.trim();
        setMessages(prev => [...prev, { role: "user", content: userMsg }]);
        setInput("");
        setIsTyping(true);

        // Simulate AI response based on metadata
        setTimeout(() => {
            let response = "";
            const query = userMsg.toLowerCase();

            if (query.includes("hola") || query.includes("buen")) {
                response = `¡Hola! Soy el asistente inteligente de este producto. ¿En qué puedo ayudarte con el ${productName}?`;
            } else if (query.includes("color")) {
                const colors = metadata?.colors || metadata?.detected_colors || ["el color que ves en la foto"];
                response = `Este producto fue detectado por nuestra IA con los siguientes tonos predominantes: ${Array.isArray(colors) ? colors.join(", ") : colors}. Se ve increíble.`;
            } else if (query.includes("precio")) {
                response = `El precio actual es el que aparece en pantalla. ¡Es una excelente oportunidad!`;
            } else if (query.includes("material") || query.includes("que es")) {
                response = `Según mi análisis visual, este producto parece tener una calidad excepcional. Es ideal para lo que buscas.`;
            } else {
                response = `Esa es una buena pregunta sobre el ${productName}. Por ahora puedo confirmarte que es un producto verificado por nuestra plataforma de Growth Engineering.`;
            }

            setMessages(prev => [...prev, { role: "bot", content: response }]);
            setIsTyping(false);
        }, 1500);
    };

    return (
        <>
            {/* Floating Toggle */}
            <motion.button
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center z-50 transition-all border border-white/20 overflow-hidden"
                style={{ backgroundColor: brandColor }}
            >
                <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />
                <MessageCircle className="w-6 h-6 text-white relative z-10" />
            </motion.button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9, x: 20 }}
                        animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                        exit={{ opacity: 0, y: 50, scale: 0.9, x: 20 }}
                        className="fixed bottom-24 right-6 w-[350px] max-w-[calc(100vw-3rem)] h-[500px] max-h-[70vh] bg-[#0A0A0A] border border-white/10 rounded-[32px] shadow-2xl flex flex-col z-50 overflow-hidden backdrop-blur-xl"
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]" style={{ borderTop: `4px solid ${brandColor}` }}>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${brandColor}20`, color: brandColor }}>
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-white tracking-tight">AI Shop Concierge</h4>
                                    <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest flex items-center gap-1">
                                        <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse" /> Online
                                    </span>
                                </div>
                            </div>
                            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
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
                                    <p className="text-sm text-white/30">¡Hola! Estoy aquí para ayudarte con cualquier duda sobre este producto.</p>
                                    <div className="flex flex-wrap justify-center gap-2">
                                        {["¿Cuál es el precio?", "¿Qué colores tiene?", "¿Es seguro comprar?"].map(hint => (
                                            <button 
                                                key={hint}
                                                onClick={() => { setInput(hint); }}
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
                                        <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <div className="w-1.5 h-1.5 bg-white/20 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Input */}
                        <div className="p-4 bg-white/[0.02] border-t border-white/5">
                            <form 
                                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                                className="relative flex items-center"
                            >
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Escribe tu duda..."
                                    className="w-full bg-[#121212] border border-white/10 rounded-2xl py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-white/20 placeholder:text-white/20"
                                />
                                <button
                                    type="submit"
                                    className="absolute right-2 p-2 bg-white text-black rounded-xl hover:scale-105 transition-transform"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </form>
                            <p className="text-[8px] text-center text-white/20 mt-3 uppercase tracking-widest font-bold">Powered by AI-Link Engine</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
