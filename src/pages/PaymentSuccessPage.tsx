import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2 } from 'lucide-react';
import { verifyPayment } from '@/db/api';

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      handleVerification(sessionId);
    } else {
      setError('No session ID found');
      setVerifying(false);
    }
  }, [searchParams]);

  const handleVerification = async (sessionId: string) => {
    try {
      const result = await verifyPayment(sessionId);
      if (result.verified) {
        setVerified(true);
      } else {
        setError('Payment not verified');
      }
    } catch (err) {
      setError('Failed to verify payment');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <MainLayout>
      <div className="container py-16">
        <div className="max-w-md mx-auto">
          {verifying ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Loader2 className="h-12 w-12 mx-auto mb-4 animate-spin text-primary" />
                <p className="text-lg">Verifying your payment...</p>
              </CardContent>
            </Card>
          ) : verified ? (
            <Card>
              <CardHeader className="text-center">
                <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
                <CardTitle className="text-2xl">Payment Successful!</CardTitle>
                <CardDescription>
                  Your order has been confirmed and is being processed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button className="w-full" onClick={() => navigate('/dashboard')}>
                  View Orders
                </Button>
                <Button variant="outline" className="w-full" onClick={() => navigate('/')}>
                  Back to Home
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Payment Verification Failed</CardTitle>
                <CardDescription>{error}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
