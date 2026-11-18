// apps/api/src/modules/revalidate/revalidate.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { loadConfig } from '@citc/config';

@Injectable()
export class RevalidateService {
  private readonly logger = new Logger(RevalidateService.name);

  async revalidateTags(tags: string[]): Promise<boolean> {
    const config = loadConfig();
    const endpoint = `${config.WEB_INTERNAL_URL}/api/revalidate`;

    try {
      this.logger.log(`Triggering on-demand revalidation for tags: ${tags.join(', ')}`);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': config.REVALIDATE_SECRET,
        },
        body: JSON.stringify({ tags }),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        this.logger.warn(`Revalidate call returned ${res.status}: ${errorText}`);
        return false;
      }

      this.logger.log(`Successfully revalidated tags: ${tags.join(', ')}`);
      return true;
    } catch (err: unknown) {
      // Don't crash write operations if web is temporarily down or during tests
      this.logger.warn(`Revalidation call failed: ${String(err)}`);
      return false;
    }
  }

  async revalidateSite(siteId: string): Promise<boolean> {
    return this.revalidateTags([`site:${siteId}`, 'site-context']);
  }
}

