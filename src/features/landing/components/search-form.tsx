import Form from 'next/form';

/** Submitting opens `action` with the fields in the address, without a full page load. */
export function SearchForm(props: React.ComponentProps<typeof Form>) {
  return <Form role='search' {...props} />;
}
