// apps/api/src/modules/themes/themes.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { prisma, type Prisma } from '@citc/db';
import { ThemeTokensSchema, type ThemeTokens } from '@citc/theme';
import { RevalidateService } from '../revalidate/revalidate.service.js';

export interface CreateThemeDto {
  name: string;
  sourceThemeId?: string;
  tokens?: ThemeTokens;
  customCss?: string;
}

export interface UpdateThemeDto {
  name?: string;
  tokens?: ThemeTokens;
  customCss?: string;
}

@Injectable()
export class ThemesService {
  private readonly logger = new Logger(ThemesService.name);

  constructor(private readonly revalidate: RevalidateService) {}

  // ---------------------------------------------------------------------------
  // List all available themes (global presets + site-specific custom themes)
  // ---------------------------------------------------------------------------
  async findAll(siteId: string) {
    const site = await prisma.site.findUnique({
      where: { id: siteId },
      select: { activeThemeId: true },
    });

    const themes = await prisma.theme.findMany({
      where: {
        OR: [{ siteId: null, isPreset: true }, { siteId }],
      },
      orderBy: [{ isPreset: 'desc' }, { createdAt: 'desc' }],
    });

    return themes.map((t) => ({
      ...t,
      isActive: t.id === site?.activeThemeId,
    }));
  }

  // ---------------------------------------------------------------------------
  // Find single theme
  // ---------------------------------------------------------------------------
  async findOne(id: string, siteId: string) {
    const theme = await prisma.theme.findFirst({
      where: {
        id,
        OR: [{ siteId: null, isPreset: true }, { siteId }],
      },
    });

    if (!theme) throw new NotFoundException('Theme not found');

    const site = await prisma.site.findUnique({
      where: { id: siteId },
      select: { activeThemeId: true },
    });

    return {
      ...theme,
      isActive: theme.id === site?.activeThemeId,
    };
  }

  // ---------------------------------------------------------------------------
  // Create / Duplicate theme
  // ---------------------------------------------------------------------------
  async create(siteId: string, dto: CreateThemeDto) {
    let tokensToUse: ThemeTokens;
    let customCssToUse: string | null = dto.customCss ?? null;

    if (dto.sourceThemeId) {
      const source = await prisma.theme.findUnique({
        where: { id: dto.sourceThemeId },
      });
      if (!source) throw new NotFoundException('Source theme not found');
      tokensToUse = source.tokens as unknown as ThemeTokens;
      if (!dto.customCss && source.customCss) {
        customCssToUse = source.customCss;
      }
    } else if (dto.tokens) {
      const parsed = ThemeTokensSchema.safeParse(dto.tokens);
      if (!parsed.success) {
        throw new BadRequestException('Invalid theme tokens');
      }
      tokensToUse = parsed.data;
    } else {
      throw new BadRequestException('Must provide either sourceThemeId or tokens');
    }

    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);

    const uniqueSlug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    return prisma.theme.create({
      data: {
        siteId,
        name: dto.name,
        slug: uniqueSlug,
        isPreset: false,
        tokens: tokensToUse as unknown as Prisma.InputJsonValue,
        customCss: customCssToUse,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Update custom theme (presets cannot be edited!)
  // ---------------------------------------------------------------------------
  async update(id: string, siteId: string, dto: UpdateThemeDto) {
    const theme = await this.findOne(id, siteId);

    if (theme.isPreset) {
      throw new ForbiddenException(
        'Global presets cannot be edited directly. Duplicate as a site theme first.',
      );
    }

    if (dto.tokens) {
      const parsed = ThemeTokensSchema.safeParse(dto.tokens);
      if (!parsed.success) {
        throw new BadRequestException('Invalid theme tokens');
      }
    }

    const updated = await prisma.theme.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.tokens ? { tokens: dto.tokens as unknown as Prisma.InputJsonValue } : {}),
        ...(dto.customCss !== undefined ? { customCss: dto.customCss } : {}),
      },
    });

    // If this theme is currently active for this site, trigger revalidation
    if (theme.isActive) {
      await this.revalidate.revalidateSite(siteId);
    }

    return updated;
  }

  // ---------------------------------------------------------------------------
  // Delete custom theme (cannot delete presets or active theme!)
  // ---------------------------------------------------------------------------
  async delete(id: string, siteId: string) {
    const theme = await this.findOne(id, siteId);

    if (theme.isPreset) {
      throw new ForbiddenException('Global presets cannot be deleted');
    }

    if (theme.isActive) {
      throw new ForbiddenException(
        'Cannot delete currently active theme. Activate another theme first.',
      );
    }

    await prisma.theme.delete({ where: { id } });
    return { deleted: true };
  }

  // ---------------------------------------------------------------------------
  // Activate theme for current site
  // ---------------------------------------------------------------------------
  async activate(id: string, siteId: string) {
    // Verify theme exists and is accessible
    await this.findOne(id, siteId);

    await prisma.site.update({
      where: { id: siteId },
      data: { activeThemeId: id },
    });

    this.logger.log(`Activated theme ${id} for site ${siteId}`);
    await this.revalidate.revalidateSite(siteId);

    return { activated: true, themeId: id, siteId };
  }

  // ---------------------------------------------------------------------------
  // Export theme as JSON
  // ---------------------------------------------------------------------------
  async exportJson(id: string, siteId: string) {
    const theme = await this.findOne(id, siteId);
    return {
      version: '1.0',
      name: theme.name,
      tokens: theme.tokens,
      customCss: theme.customCss,
      exportedAt: new Date().toISOString(),
    };
  }

  // ---------------------------------------------------------------------------
  // Import theme from JSON
  // ---------------------------------------------------------------------------
  async importJson(siteId: string, data: { name?: string; tokens: ThemeTokens; customCss?: string }) {
    const parsed = ThemeTokensSchema.safeParse(data.tokens);
    if (!parsed.success) {
      throw new BadRequestException('Invalid theme tokens in import file');
    }

    const themeName = data.name || 'Imported Theme';
    return this.create(siteId, {
      name: themeName,
      tokens: parsed.data,
      customCss: data.customCss,
    });
  }
}

