// SINISO, Packaging Details, printed p. 116. One 20′ GP per order.
export function slabTrial(packages: number, lost: number, demand: number) {
  const count = packages * 24;
  const area = (count * 512) / 100;
  const usable = ((count - lost) * 512) / 100;
  const allocated = Math.min(usable, demand);
  return { count, area, usable, allocated, tonnes: (count * 150) / 1000 };
}
