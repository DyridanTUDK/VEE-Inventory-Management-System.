import React, { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { ArrowRight, Building2, KeyRound, LockKeyhole, Mail } from 'lucide-react';
import { useInventory } from '../../context/InventoryContext';
import { Button } from '../../components/ui/button';
import { FormItem, FormLabel, FormMessage } from '../../components/ui/form';
import { Input } from '../../components/ui/input';
import { VeeLogo } from '../shared-ui/VeeLogo';

type AuthMode = 'signin' | 'signup';

const GoogleLogo: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 18 18" className="h-5 w-5">
    <path fill="#EA4335" d="M17.64 9.2045c0-.6386-.0573-1.2527-.1636-1.8409H9v3.4818h4.8436c-.2086 1.125-.8427 2.0782-1.796 2.7145v2.2582h2.9082c1.7027-1.5673 2.6842-3.8755 2.6842-6.6136z" />
    <path fill="#4285F4" d="M9 18c2.43 0 4.4673-.8059 5.9564-2.1818l-2.9082-2.2582c-.8059.54-1.8436.8591-3.0482.8591-2.3455 0-4.3318-1.5845-5.0409-3.7155H.9532v2.3318C2.4341 15.9832 5.4818 18 9 18z" />
    <path fill="#FBBC05" d="M3.9591 10.0409A5.4094 5.4094 0 0 1 3.675 8.5c0-.5355.0973-1.0564.2841-1.5409V4.6273H.9532A8.9998 8.9998 0 0 0 0 8.5c0 1.4518.3477 2.8245.9532 3.8727l3.0059-2.3318z" />
    <path fill="#34A853" d="M9 3.2436c1.3214 0 2.5077.4541 3.4418 1.3455l2.5814-2.5814C13.4636.5932 11.4259 0 9 0 5.4818 0 2.4341 2.0168.9532 4.6273l3.0059 2.3318C4.6682 4.8282 6.6545 3.2436 9 3.2436z" />
  </svg>
);

export const AuthScreen: React.FC = () => {
  const { login, signUp, loginWithGoogle } = useInventory();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [error, setError] = useState('');
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const isSignup = mode === 'signup';

  const form = useForm({
    defaultValues: { email: '', password: '', confirmPassword: '', workspaceName: '', inviteCode: '' },
    validators: {
      onSubmit: ({ value }) => {
        if (!value.email.trim()) return 'Enter your email address.';
        if (!/^\S+@\S+\.\S+$/.test(value.email)) return 'Enter a valid email address.';
        if (!value.password) return 'Enter your password.';
        if (isSignup && value.password.length < 6) return 'Choose a password with at least 6 characters.';
        if (isSignup && !value.workspaceName.trim() && !value.inviteCode.trim()) return 'Enter a workspace name or an invite code.';
        return undefined;
      },
    },
    onSubmit: async ({ value }) => {
      if (isSignup && value.password !== value.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      const result = isSignup
        ? await signUp(value.email, value.password, value.workspaceName, value.inviteCode)
        : await login(value.email, value.password);

      if (!result.success) {
        setError(result.error || (isSignup ? 'Unable to create your account.' : 'Unable to sign in.'));
        return;
      }
      setError('');
    },
  });

  const toggleMode = () => {
    setMode((currentMode) => currentMode === 'signin' ? 'signup' : 'signin');
    setError('');
    form.reset();
  };

  const handleGoogleSignIn = async () => {
    const setup = isSignup ? form.state.values : undefined;
    if (isSignup && !setup?.workspaceName.trim() && !setup?.inviteCode.trim()) {
      setError('Enter a workspace name or an invite code before continuing with Google.');
      return;
    }
    setGoogleSubmitting(true);
    setError('');
    const result = await loginWithGoogle(setup?.workspaceName, setup?.inviteCode);
    if (!result.success) setError(result.error || 'Unable to continue with Google.');
    setGoogleSubmitting(false);
  };

  return (
    <main className="min-h-screen bg-[#EDEFEA] px-4 py-6 text-[#221F1F] sm:px-8 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl overflow-hidden rounded-[1.5rem] border border-[#D8DED8] bg-[#FAF9F4] shadow-[0_20px_60px_rgba(35,45,40,0.12)] sm:min-h-[calc(100vh-5rem)]">
        <section className="relative hidden w-[42%] overflow-hidden bg-[#101820] p-9 lg:flex lg:items-start xl:p-12">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[36px] border-[#005AAA]/20" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border-[44px] border-[#FDB812]/10" />
          <div className="relative"><VeeLogo light /></div>
        </section>

        <section className="flex w-full flex-col justify-center bg-[#FAF9F4] px-6 py-8 sm:px-12 lg:w-[58%] lg:px-16">
          <div className="mb-8 lg:hidden"><VeeLogo /></div>

          <div className="mb-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#005AAA]">VEE Inventory ERP</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.05em] text-[#101820] sm:text-4xl">{isSignup ? 'Create your account' : 'Sign in'}</h1>
            <p className="mt-2 text-sm leading-6 text-[#6D7E74]">
              {isSignup ? 'Create an account to start managing VEE inventory.' : 'Use your VEE account to access inventory.'}
            </p>
          </div>

          <Button type="button" variant="outline" size="lg" disabled={googleSubmitting} onClick={() => void handleGoogleSignIn()} className="h-11 w-full rounded-lg border-[#C9D3CB] bg-[#FCFBF7] text-[#344054] hover:bg-[#F3F7F2]">
            <GoogleLogo />
            {googleSubmitting ? 'Connecting to Google…' : 'Continue with Google'}
          </Button>

          <div className="my-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#92A198]">
            <span className="h-px flex-1 bg-[#D8DED8]" />
            <span>or use email</span>
            <span className="h-px flex-1 bg-[#D8DED8]" />
          </div>

          <form onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); void form.handleSubmit(); }} className="space-y-4">
            {isSignup && <>
              <form.Field name="workspaceName" validators={{
                onChange: ({ value }) => value.trim() || form.state.values.inviteCode.trim() ? undefined : 'Workspace name is required when no invite code is used.',
              }}>
                {(field) => <FormItem>
                  <FormLabel>Workspace name</FormLabel>
                  <span className="relative block">
                    <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92A198]" />
                    <Input value={field.state.value} onChange={(event) => { field.handleChange(event.target.value); setError(''); }} onBlur={field.handleBlur} disabled={Boolean(form.state.values.inviteCode.trim())} type="text" placeholder="e.g. Victor Electrical" autoComplete="organization" className="h-11 rounded-lg bg-[#FCFBF7] pl-10 disabled:cursor-not-allowed disabled:bg-[#F2F4F7]" aria-invalid={field.state.meta.errors.length > 0} />
                  </span>
                  <p className="text-[11px] text-[#7B8B82]">{form.state.values.inviteCode.trim() ? 'Invite code entered: this account will join that workspace.' : 'Only enter a name when creating a new workspace. To join an existing workspace, leave this blank and use the owner-generated invite code below.'}</p>
                  <FormMessage>{field.state.meta.errors[0]}</FormMessage>
                </FormItem>}
              </form.Field>

              <form.Field name="inviteCode">
                {(field) => <FormItem>
                  <FormLabel>Workspace invite code <span className="font-normal normal-case tracking-normal">(optional)</span></FormLabel>
                  <span className="relative block">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92A198]" />
                    <Input value={field.state.value} onChange={(event) => { field.handleChange(event.target.value.toUpperCase()); setError(''); }} onBlur={field.handleBlur} type="text" placeholder="e.g. A1B2C3D4" autoComplete="off" className="h-11 rounded-lg bg-[#FCFBF7] pl-10 font-mono uppercase tracking-[0.12em]" />
                  </span>
                  <p className="text-[11px] text-[#7B8B82]">Use the code shared by a workspace owner to join their workspace.</p>
                </FormItem>}
              </form.Field>
            </>}

            <form.Field name="email" validators={{
              onChange: ({ value }) => !value.trim() ? 'Email is required.' : !/^\S+@\S+\.\S+$/.test(value) ? 'Enter a valid email address.' : undefined,
            }}>
              {(field) => <FormItem>
                <FormLabel>Email address</FormLabel>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92A198]" />
                  <Input value={field.state.value} onChange={(event) => { field.handleChange(event.target.value); setError(''); }} onBlur={field.handleBlur} type="email" placeholder="you@company.com" autoComplete="email" className="h-11 rounded-lg bg-[#FCFBF7] pl-10" aria-invalid={field.state.meta.errors.length > 0} />
                </span>
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>}
            </form.Field>

            <form.Field name="password" validators={{
              onChange: ({ value }) => !value ? 'Password is required.' : undefined,
            }}>
              {(field) => <FormItem>
                <FormLabel>Password</FormLabel>
                <span className="relative block">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92A198]" />
                  <Input value={field.state.value} onChange={(event) => { field.handleChange(event.target.value); setError(''); }} onBlur={field.handleBlur} type="password" placeholder={isSignup ? 'At least 6 characters' : 'Enter password'} autoComplete={isSignup ? 'new-password' : 'current-password'} className="h-11 rounded-lg bg-[#FCFBF7] pl-10" aria-invalid={field.state.meta.errors.length > 0} />
                </span>
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>}
            </form.Field>

            {isSignup && <form.Field name="confirmPassword" validators={{
              onChange: ({ value }) => !value ? 'Confirm your password.' : undefined,
            }}>
              {(field) => <FormItem>
                <FormLabel>Confirm password</FormLabel>
                <span className="relative block">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92A198]" />
                  <Input value={field.state.value} onChange={(event) => { field.handleChange(event.target.value); setError(''); }} onBlur={field.handleBlur} type="password" placeholder="Re-enter password" autoComplete="new-password" className="h-11 rounded-lg bg-[#FCFBF7] pl-10" aria-invalid={field.state.meta.errors.length > 0} />
                </span>
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>}
            </form.Field>}

            {error && <p role="alert" className="rounded-lg border border-[#F0C8C8] bg-[#FFF5F5] px-3.5 py-2.5 text-xs text-[#B13D3D]">{error}</p>}

            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => <Button type="submit" size="lg" disabled={isSubmitting || googleSubmitting} className="group h-11 w-full rounded-lg bg-[#143B2B] hover:bg-[#205B3E]">
                {isSubmitting ? (isSignup ? 'Creating account…' : 'Signing in…') : (isSignup ? 'Create account' : 'Sign in to ERP')}
                {!isSubmitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
              </Button>}
            </form.Subscribe>
          </form>

          <p className="mt-6 text-center text-sm text-[#6D7E74]">
            {isSignup ? 'Already have an account?' : 'Need an account?'}{' '}
            <Button type="button" variant="link" size="sm" onClick={toggleMode} className="h-auto px-0 py-0 font-semibold text-[#005AAA]">
              {isSignup ? 'Sign in' : 'Sign up'}
            </Button>
          </p>
        </section>
      </div>
    </main>
  );
};
