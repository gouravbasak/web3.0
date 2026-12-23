export default function PromoBar() {
  const message = "Free Shipping on Orders over ₹9,999 • 5% Off Prepaid Orders";

  return (
    <div
      role="region"
      aria-label="Store promotions"
      className="marquee-wrapper w-full bg-[#3B2C1E]/92 text-[#F4D9A0] text-[11px] font-medium tracking-[0.2em] uppercase border-b border-[rgba(244,217,160,0.2)] overflow-hidden whitespace-nowrap"
    >
      <div className="animate-marquee py-2.5 flex items-center gap-12 pr-12">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <span key={idx} className="inline-flex items-center gap-12">
            <span>{message}</span>
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-[#C8792C]"
            />
          </span>
        ))}
      </div>
    </div>
  );
}
