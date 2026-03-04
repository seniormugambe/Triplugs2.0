import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Share2,
  Mail,
  Copy,
  QrCode,
  MessageCircle,
  Facebook,
  Twitter,
  Linkedin,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import QRCodeDataUrl from '@/components/ui/qrcodedataurl';

interface ShareInviteProps {
  title: string;
  description: string;
  url: string;
  type: 'event' | 'venue' | 'guide' | 'product' | 'equipment' | 'transportation' | 'blog';
  imageUrl?: string;
}

export function ShareInvite({ title, description, url, type, imageUrl }: ShareInviteProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [emailForm, setEmailForm] = useState({
    to: '',
    message: '',
  });

  const fullUrl = `${window.location.origin}${url}`;
  const shareText = `Check out this ${type}: ${title}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleEmailInvite = async () => {
    if (!emailForm.to) {
      toast.error('Please enter an email address');
      return;
    }

    try {
      setSending(true);
      const { error } = await supabase.functions.invoke('send-invitation', {
        body: {
          to: emailForm.to,
          subject: `Invitation: ${title}`,
          message: emailForm.message || `I thought you might be interested in this ${type}!`,
          title,
          description,
          url: fullUrl,
          imageUrl,
        },
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        console.error('Email invitation error:', errorMsg || error?.message);
        throw new Error('Failed to send invitation');
      }

      toast.success('Invitation sent successfully!');
      setEmailForm({ to: '', message: '' });
      setOpen(false);
    } catch (error) {
      console.error('Failed to send invitation:', error);
      toast.error('Failed to send invitation. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const shareLinks = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${fullUrl}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(fullUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullUrl)}`,
  };

  const handleSocialShare = (platform: keyof typeof shareLinks) => {
    window.open(shareLinks[platform], '_blank', 'width=600,height=400');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2 className="h-4 w-4 mr-2" />
          Share & Invite
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Share & Invite Friends</DialogTitle>
          <DialogDescription>
            Invite your friends to check out this {type}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="link" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="link">Link</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="qr">QR Code</TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="space-y-4">
            <div className="space-y-2">
              <Label>Share Link</Label>
              <div className="flex gap-2">
                <Input value={fullUrl} readOnly className="flex-1" />
                <Button onClick={handleCopyLink} variant="outline">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Share on Social Media</Label>
              <div className="grid grid-cols-4 gap-2">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleSocialShare('whatsapp')}
                  className="flex flex-col items-center gap-1 h-auto py-3"
                >
                  <MessageCircle className="h-5 w-5 text-green-600" />
                  <span className="text-xs">WhatsApp</span>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleSocialShare('facebook')}
                  className="flex flex-col items-center gap-1 h-auto py-3"
                >
                  <Facebook className="h-5 w-5 text-blue-600" />
                  <span className="text-xs">Facebook</span>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleSocialShare('twitter')}
                  className="flex flex-col items-center gap-1 h-auto py-3"
                >
                  <Twitter className="h-5 w-5 text-sky-500" />
                  <span className="text-xs">Twitter</span>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleSocialShare('linkedin')}
                  className="flex flex-col items-center gap-1 h-auto py-3"
                >
                  <Linkedin className="h-5 w-5 text-blue-700" />
                  <span className="text-xs">LinkedIn</span>
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="email" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-to">Recipient Email *</Label>
              <Input
                id="email-to"
                type="email"
                placeholder="friend@example.com"
                value={emailForm.to}
                onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-message">Personal Message (Optional)</Label>
              <Textarea
                id="email-message"
                placeholder="Add a personal message to your invitation..."
                rows={4}
                value={emailForm.message}
                onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
              />
            </div>

            <Button onClick={handleEmailInvite} disabled={sending} className="w-full">
              {sending ? (
                <>Sending...</>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Invitation
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="qr" className="space-y-4">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Scan this QR code to share with friends nearby
              </p>
              <div className="bg-white p-4 rounded-lg">
                <QRCodeDataUrl text={fullUrl} width={200} />
              </div>
              <Button onClick={handleCopyLink} variant="outline" className="w-full">
                <Copy className="h-4 w-4 mr-2" />
                Copy Link
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
