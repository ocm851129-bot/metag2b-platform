export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";

export default async function FAQPage() {
  const faqs = await prisma.fAQ.findMany({ where: { isActive: true }, orderBy: [{ category: "asc" }, { order: "asc" }] }).catch(() => [] as Awaited<ReturnType<typeof prisma.fAQ.findMany>>);

  const grouped = faqs.reduce((acc, faq) => {
    if (!acc[faq.category]) acc[faq.category] = [];
    acc[faq.category].push(faq);
    return acc;
  }, {} as Record<string, typeof faqs>);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">자주 묻는 질문</h1>
          <p className="text-sm text-gray-500 mt-1">MetaG2B 서비스 이용에 관한 FAQ</p>
        </div>

        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <h2 className="text-sm font-semibold text-blue-600 mb-3 uppercase tracking-wide">{category}</h2>
              <div className="space-y-3">
                {items.map((faq) => (
                  <details key={faq.id} className="bg-white rounded-xl border border-gray-200 group">
                    <summary className="flex items-center justify-between p-5 cursor-pointer list-none">
                      <span className="font-medium text-gray-900 pr-4">Q. {faq.question}</span>
                      <span className="text-gray-400 text-lg group-open:rotate-180 transition-transform shrink-0">▾</span>
                    </summary>
                    <div className="px-5 pb-5 pt-0">
                      <div className="p-4 bg-blue-50 rounded-lg text-sm text-gray-700 leading-relaxed">
                        <span className="font-medium text-blue-600">A.</span> {faq.answer}
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-6 bg-blue-600 rounded-xl text-white text-center">
          <h3 className="font-semibold mb-1">더 궁금한 점이 있으신가요?</h3>
          <p className="text-sm text-blue-100 mb-3">support@metag2b.com으로 문의해 주세요.</p>
          <a
            href="mailto:support@metag2b.com"
            className="inline-block px-5 py-2 bg-white text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors"
          >
            이메일 문의
          </a>
        </div>
      </div>
    </div>
  );
}
