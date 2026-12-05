export function EmptyChart({ message }: { message: string }) {
  return (
    <div className='text-muted-foreground flex min-h-[250px] w-full items-center justify-center text-sm'>
      {message}
    </div>
  );
}
