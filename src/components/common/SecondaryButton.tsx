import { PrimaryButton, type PrimaryButtonProps } from '@/components/common/PrimaryButton';

export type SecondaryButtonProps = Omit<PrimaryButtonProps, 'variant'>;

export function SecondaryButton(props: SecondaryButtonProps) {
  return <PrimaryButton {...props} variant="secondary" />;
}

