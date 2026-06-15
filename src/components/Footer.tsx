import { useMemo } from "react";
import { randomTip } from "@/lib/kitchen";

export const Footer = () => {
  const tip = useMemo(randomTip, []);
  return (
    <footer className="mt-12 border-t bg-card/50 backdrop-blur">
      <div className="container py-6 text-center text-sm text-muted-foreground">
        <span className="font-medium text-primary">💡 Cooking tip:</span> {tip}
      </div>
    </footer>
  );
};
