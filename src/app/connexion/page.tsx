'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import SignInCard from '@/components/ui/sign-in-card-2';
import { createClient } from '@/lib/supabase';

export default function ConnexionPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const supabase = createClient();

        const { data, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (authError) {
            setError('Email ou mot de passe incorrect');
            setLoading(false);
            return;
        }

        // Simple check: if admin email, go to admin dashboard
        if (data.user.email === 'tutoplus2025@gmail.com') {
            router.push('/admin');
        } else {
            router.push('/tableau-de-bord');
        }
    };

    return (
        <SignInCard
            email={email}
            password={password}
            error={error}
            loading={loading}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={handleLogin}
        />
    );
}
