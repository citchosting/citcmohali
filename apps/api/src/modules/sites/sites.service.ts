// apps/api/src/modules/sites/sites.service.ts
import { Injectable } from '@nestjs/common';
import { prisma } from '@citc/db';

@Injectable()
export class SitesService {
  // =========================================================================
  // CADDY ON-DEMAND TLS ASK ENDPOINT
  // =========================================================================

  async checkTlsAsk(rawDomain: string): Promise<boolean> {
    if (!rawDomain) return false;
    const cleanHost = (rawDomain.split(':')[0] || '').toLowerCase().trim();
    const domain = await prisma.domain.findUnique({
      where: { host: cleanHost },
    });

    return Boolean(domain);
  }
}
