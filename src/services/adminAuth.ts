import type express from 'express';
import { istekUid } from '../../sunucu/hesap';

/** İstekteki Bearer jeton ya da oturum çerezinden doğrulanmış uid (hesap kaydı olmalı). */
export function verifiedUid(req: express.Request): string | null { return istekUid(req); }
