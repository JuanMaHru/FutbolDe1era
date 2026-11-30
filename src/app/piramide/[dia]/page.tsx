import { PyramidGame } from "@/components/PyramidGame";
export default async function Page({ params }: { params: Promise<{ dia: string }> }) {
  const { dia } = await params;
  return <PyramidGame day={Number(dia)} />;
}
