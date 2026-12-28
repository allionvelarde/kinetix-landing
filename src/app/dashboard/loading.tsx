import { PageTitleSkeleton, RowsSkeleton } from './ui';

export default function Loading() {
  return (
    <>
      <PageTitleSkeleton />
      <RowsSkeleton rows={5} />
    </>
  );
}
