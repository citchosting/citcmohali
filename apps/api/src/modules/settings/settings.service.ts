// apps/api/src/modules/settings/settings.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { prisma, type Prisma } from '@citc/db';
import { RevalidateService } from '../revalidate/revalidate.service.js';

export type SettingsGroup =
  | 'general'
  | 'contact'
  | 'social'
  | 'header'
  | 'footer'
  | 'floating'
  | 'integrations'
  | 'scripts'
  | 'seo'
  | 'mail'
  | 'media'
  | 'cookie';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly revalidate: RevalidateService) {}

  async getGroup(siteId: string, group: string): Promise<Record<string, unknown>> {
    const setting = await prisma.siteSetting.findUnique({
      where: { siteId },
    });

    if (!setting) return {};
    const val = (setting as Record<string, unknown>)[group];
    return (val as Record<string, unknown>) || {};
  }

  async getAllGroups(siteId: string): Promise<Record<string, Record<string, unknown>>> {
    const setting = await prisma.siteSetting.findUnique({
      where: { siteId },
    });

    if (!setting) return {};

    const groups: SettingsGroup[] = [
      'general',
      'contact',
      'social',
      'header',
      'footer',
      'floating',
      'integrations',
      'scripts',
      'seo',
      'mail',
      'media',
      'cookie',
    ];

    const result: Record<string, Record<string, unknown>> = {};
    for (const g of groups) {
      result[g] = ((setting as Record<string, unknown>)[g] as Record<string, unknown>) || {};
    }
    return result;
  }

  async updateGroup(
    siteId: string,
    group: string,
    data: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const existing = await this.getGroup(siteId, group);
    const merged = { ...existing, ...data };

    const updatePayload: Record<string, Prisma.InputJsonValue> = {
      [group]: merged as unknown as Prisma.InputJsonValue,
    };

    const updated = await prisma.siteSetting.upsert({
      where: { siteId },
      update: updatePayload,
      create: {
        siteId,
        general: {},
        contact: {},
        social: {},
        header: {},
        footer: {},
        floating: {},
        integrations: {},
        scripts: {},
        seo: {},
        mail: {},
        media: {},
        cookie: {},
        ...updatePayload,
      },
    });

    this.logger.log(`Updated setting group "${group}" for site ${siteId}`);
    await this.revalidate.revalidateTags([`site:${siteId}`, `settings:${siteId}:${group}`]);

    return ((updated as Record<string, unknown>)[group] as Record<string, unknown>) || {};
  }
}
