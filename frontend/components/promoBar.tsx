export default function PromoBar() {
  return (
    <div className="w-full bg-[#473626] text-[#F4D9A0] text-xs font-medium tracking-wider uppercase border-b border-[rgba(244,217,160,0.18)] overflow-hidden whitespace-nowrap">
      <div className="animate-marquee py-2.5 flex gap-12">
        {/* Repeat the message 3–4 times for smooth infinite scroll */}
        <span>Free Shipping + 40% Off on Orders over 9999</span>
        <span>Free Shipping + 40% Off on Orders over 9999</span>
        <span>Free Shipping + 40% Off on Orders over 9999</span>
        <span>Free Shipping + 40% Off on Orders over 9999</span>
        <span>Free Shipping + 40% Off on Orders over 9999</span>
        <span>Free Shipping + 40% Off on Orders over 9999</span>
      </div>
    </div>
  );
}
