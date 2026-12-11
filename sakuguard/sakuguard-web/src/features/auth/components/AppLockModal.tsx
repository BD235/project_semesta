import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Input, Label } from '@/shared/components/ui/input';

export default function AppLockModal({
  isOpen,
  expectedPin,
  onUnlock,
}: {
  isOpen: boolean;
  expectedPin: string;
  onUnlock: () => void;
}) {
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (!isOpen) setPin('');
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      onUnlock();
    } else {
      alert('PIN salah');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onUnlock()}>
      <DialogContent onClose={onUnlock}>
        <DialogHeader>
          <DialogTitle>Kunci Layar</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Label htmlFor="pin">Masukkan PIN</Label>
          <Input
            id="pin"
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            autoFocus
          />
          <button type="submit" className="w-full bg-emerald-600 text-white py-1 rounded">
            Buka Kunci
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
