import { BtnLink, Card, PageTitle } from '@/components/ui';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle
        title="That page isn’t here"
        sub="The link may be old or mistyped. Your plans, logs and meals in this browser are unchanged."
      />
      <Card>
        <div className="flex flex-wrap gap-2">
          <BtnLink href="/today">Go to Today</BtnLink>
          <BtnLink href="/plans" variant="secondary">Plans</BtnLink>
          <BtnLink href="/exercises" variant="secondary">Exercise library</BtnLink>
          <BtnLink href="/" variant="secondary">Home</BtnLink>
        </div>
      </Card>
    </div>
  );
}
