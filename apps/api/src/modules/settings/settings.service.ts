// apps/api/src/modules/settings/settings.service.ts
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { prisma, type Prisma } from '@citc/db';
import { CentreProfileSchema, DEFAULT_MODULES, type ModulesConfig } from '@citc/shared';
import { RevalidateService } from '../revalidate/revalidate.service.js';
import { CentreContextService } from './centre-context.service.js';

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
  | 'cookie'
  | 'centre'
  | 'modules';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private readonly revalidate: RevalidateService,
    private readonly centreContext: CentreContextService,
  ) {}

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
      'centre',
      'modules',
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
    if (group === 'centre' || group === 'modules') {
      await this.centreContext.invalidate(siteId);
    }
    await this.revalidate.revalidateTags([`site:${siteId}`, `settings:${siteId}:${group}`]);

    return ((updated as Record<string, unknown>)[group] as Record<string, unknown>) || {};
  }

  async getCentre(siteId: string) {
    const setting = await prisma.siteSetting.findUnique({
      where: { siteId },
      select: { centre: true },
    });
    return (setting?.centre as Record<string, unknown>) || { name: 'CITC Centre' };
  }

  async updateCentre(siteId: string, body: unknown) {
    const parsed = CentreProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid centre profile payload',
        issues: parsed.error.issues,
      });
    }
    const updated = await prisma.siteSetting.upsert({
      where: { siteId },
      update: { centre: parsed.data as unknown as Prisma.InputJsonValue },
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
        centre: parsed.data as unknown as Prisma.InputJsonValue,
      },
    });
    await this.centreContext.invalidate(siteId);
    await this.revalidate.revalidateTags([`site:${siteId}`, `settings:${siteId}:centre`]);
    return updated.centre;
  }

  async getModules(siteId: string) {
    return this.centreContext.getModules(siteId);
  }

  async updateModules(siteId: string, body: ModulesConfig) {
    const current = await this.centreContext.getModules(siteId);
    const merged = { ...DEFAULT_MODULES, ...current, ...body };
    await prisma.siteSetting.upsert({
      where: { siteId },
      update: { modules: merged as unknown as Prisma.InputJsonValue },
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
        modules: merged as unknown as Prisma.InputJsonValue,
      },
    });
    await this.centreContext.invalidate(siteId);
    await this.revalidate.revalidateTags([`site:${siteId}`, `settings:${siteId}:modules`]);
    return merged;
  }
}
