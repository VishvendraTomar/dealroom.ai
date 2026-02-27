export default function PrototypePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <div className="min-h-screen bg-white text-gray-900 flex items-center justify-center">
      <h1 className="text-2xl font-bold">Prototype Preview</h1>
    </div>
  );
}
