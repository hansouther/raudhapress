import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/api";

export const WhatsAppButton = ({ phone, text, label = "Chat via WhatsApp", testid, variant = "solid", className = "" }) => {
  const styles = variant === "solid"
    ? "bg-[#1F7A4D] text-white hover:bg-[#17603C]"
    : "border border-[#1F7A4D] bg-white text-[#1F7A4D] hover:bg-[#EAF5EE]";
  return (
    <Button asChild className={`rounded-none ${styles} ${className}`} data-testid={testid}>
      <a href={waLink(phone, text)} target="_blank" rel="noreferrer">
        <MessageCircle className="mr-2 h-4 w-4" />
        {label}
      </a>
    </Button>
  );
};

export const WhatsAppFloat = ({ phone, text }) => (
  <a href={waLink(phone, text)} target="_blank" rel="noreferrer" data-testid="wa-float-btn"
    className="fixed bottom-6 right-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#1F7A4D] text-white shadow-xl transition-transform duration-300 hover:-translate-y-1">
    <MessageCircle className="h-6 w-6" />
  </a>
);
