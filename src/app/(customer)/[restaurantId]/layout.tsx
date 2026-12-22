import { prisma } from '@/lib/prisma';

export default async function CustomerRestaurantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ restaurantId: string }>;
}) {
  const { restaurantId } = await params;

  let theme: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  } | null = null;

  try {
    const restaurant = await prisma.restaurant.findFirst({
      where: {
        OR: [{ RestaurantID: restaurantId }, { slug: restaurantId }],
      },
      include: {
        RestaurantTheme: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
        },
      },
    });

    const t = restaurant?.RestaurantTheme[0];
    if (t) {
      theme = {
        primary: t.customerPrimaryColor || '#2563EB',
        secondary: t.customerSecondaryColor || '#0F172A',
        accent: t.customerAccentColor || '#22C55E',
        background: t.customerBackgroundColor || '#111111',
        text: t.customerTextColor || '#FFFFFF',
      };
    }
  } catch {
    // Fallback to default customer styling
  }

  return (
    <div
      data-customer-theme
      style={
        theme
          ? ({
              '--customer-primary': theme.primary,
              '--customer-secondary': theme.secondary,
              '--customer-accent': theme.accent,
              '--customer-bg': theme.background,
              '--customer-text': theme.text,
              backgroundColor: theme.background,
              color: theme.text,
              minHeight: '100%',
            } as React.CSSProperties)
          : undefined
      }
    >
      {theme && (
        <style>{`
          [data-customer-theme] {
            background-color: ${theme.background} !important;
            color: ${theme.text} !important;
          }
          [data-customer-theme] .bg-\\[\\#111111\\] {
            background-color: ${theme.background} !important;
          }
          [data-customer-theme] .bg-\\[\\#1a1a1a\\],
          [data-customer-theme] .bg-\\[\\#181818\\] {
            background-color: ${theme.secondary} !important;
          }
          [data-customer-theme] .bg-\\[\\#eec777\\],
          [data-customer-theme] .bg-orange-500,
          [data-customer-theme] .bg-emerald-500 {
            background-color: ${theme.accent} !important;
          }
          [data-customer-theme] .text-\\[\\#eec777\\],
          [data-customer-theme] .text-orange-500,
          [data-customer-theme] .text-orange-400 {
            color: ${theme.primary} !important;
          }
          [data-customer-theme] .border-\\[\\#eec777\\] {
            border-color: ${theme.primary} !important;
          }
        `}</style>
      )}
      {children}
    </div>
  );
}
