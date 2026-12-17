import type { PublicPrice } from '@/data/public-prices';

export default function WholesalePriceCells({ price }: { price?: PublicPrice }) {
  if (!price) {
    return <td colSpan={3} className="max-md:col-span-6 px-4 py-3 text-right text-sm text-[#54645b]">On request</td>;
  }
  return (
    <>
      {([10, 50, 200] as const).map((qty) => (
        <td key={qty} className={`whitespace-nowrap px-4 py-3 text-right font-mono max-md:col-span-2 max-md:text-left ${qty === 10 ? 'font-bold text-[#101816]' : qty === 50 ? 'text-[#54645b]' : 'text-[#116b44]'}`}>
          <span className="block font-sans text-xs font-normal text-[#54645b] md:hidden">{qty}+ pcs</span>
          ${price[`p${qty}`].toFixed(2)}
        </td>
      ))}
    </>
  );
}
