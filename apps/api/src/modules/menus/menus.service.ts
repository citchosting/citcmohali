// apps/api/src/modules/menus/menus.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { prisma, type Prisma } from '@citc/db';
import { RevalidateService } from '../revalidate/revalidate.service.js';

export interface MenuItem {
  id: string;
  label: string;
  url: string;
  target?: '_self' | '_blank';
  badge?: string;
  children?: MenuItem[];
  isMega?: boolean;
  megaColumns?: Array<{
    title: string;
    items: Array<{
      label: string;
      url: string;
      description?: string;
      icon?: string;
    }>;
  }>;
}

@Injectable()
export class MenusService {
  private readonly logger = new Logger(MenusService.name);

  constructor(private readonly revalidate: RevalidateService) {}

  async findAll(siteId: string) {
    return prisma.menu.findMany({
      where: { siteId },
      orderBy: { key: 'asc' },
    });
  }

  async findByKey(siteId: string, key: string) {
    let menu = await prisma.menu.findUnique({
      where: {
        siteId_key: { siteId, key },
      },
    });

    if (!menu) {
      const defaultName = key.charAt(0).toUpperCase() + key.slice(1);
      menu = await prisma.menu.create({
        data: {
          siteId,
          key,
          name: defaultName,
          items: [],
        },
      });
    }

    return menu;
  }

  async updateMenu(siteId: string, key: string, items: MenuItem[], name?: string) {
    const defaultName = key.charAt(0).toUpperCase() + key.slice(1);

    const updated = await prisma.menu.upsert({
      where: {
        siteId_key: { siteId, key },
      },
      update: {
        items: items as unknown as Prisma.InputJsonValue,
        ...(name ? { name } : {}),
      },
      create: {
        siteId,
        key,
        name: name || defaultName,
        items: items as unknown as Prisma.InputJsonValue,
      },
    });

    this.logger.log(`Updated menu "${key}" for site ${siteId}`);
    await this.revalidate.revalidateTags([`site:${siteId}`, `menus:${siteId}`]);

    return updated;
  }
}
