// apps/api/src/common/providers/current-site.provider.ts

import { Injectable, OnModuleInit } from '@nestjs/common';
import { prisma } from '@citc/db';
import type { Site } from '@citc/db';

@Injectable()
export class CurrentSiteProvider implements OnModuleInit {
  private site!: Site;

  async onModuleInit(): Promise<void> {
    await this.reload();
  }

  async reload(): Promise<void> {
    const mainSite =
      (await prisma.site.findFirst({ where: { key: 'main' } })) ||
      (await prisma.site.findFirst({ where: { key: 'citc-main' } })) ||
      (await prisma.site.findFirst());

    if (!mainSite) {
      throw new Error('No site found in database. Please run database seed.');
    }
    this.site = mainSite;
  }

  get id(): string {
    return this.site.id;
  }

  get current(): Site {
    return this.site;
  }
}

