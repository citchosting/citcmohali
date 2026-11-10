// apps/api/src/modules/media/media.controller.ts
// Upload endpoint, media library CRUD, private file streaming, folder management

import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ParseIntPipe,
  DefaultValuePipe,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import type { MediaStatus } from '@citc/db';
import { MediaService } from './media.service.js';

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
@Controller('admin/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  // ---------------------------------------------------------------------------
  // POST /admin/media/upload
  // ---------------------------------------------------------------------------
  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @Permissions('media.write')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder: string | undefined,
    @Body('alt') alt: string | undefined,
    @Body('caption') caption: string | undefined,
    @Body('qualityMode') qualityMode: string | undefined,
    @Body('isPrivate') isPrivateStr: string | undefined,
    @CurrentUser() user: AuthUser,
    @CurrentSite() site: SiteContext,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');

    const isPrivate = isPrivateStr === 'true';
    const allowedQualityModes = ['visually-lossless', 'balanced', 'lossless'] as const;
    const resolvedQuality = allowedQualityModes.includes(qualityMode as (typeof allowedQualityModes)[number])
      ? (qualityMode as (typeof allowedQualityModes)[number])
      : 'visually-lossless';

    return this.mediaService.upload(file, {
      siteId: site.id,
      siteKey: site.key,
      uploadedById: user.id,
      folder,
      isPrivate,
      qualityMode: resolvedQuality,
      alt,
      caption,
    });
  }

  // ---------------------------------------------------------------------------
  // GET /admin/media
  // ---------------------------------------------------------------------------
  @Get()
  @Permissions('media.read')
  async findAll(
    @CurrentSite() site: SiteContext,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(30), ParseIntPipe) pageSize: number,
    @Query('search') search?: string,
    @Query('mimeType') mimeType?: string,
    @Query('folder') folder?: string,
    @Query('status') status?: MediaStatus,
  ) {
    return this.mediaService.findAll({
      siteId: site.id,
      page,
      pageSize: Math.min(pageSize, 100),
      search,
      mimeType,
      folder,
      status,
    });
  }

  // ---------------------------------------------------------------------------
  // GET /admin/media/storage-usage
  // ---------------------------------------------------------------------------
  @Get('storage-usage')
  @Permissions('media.read')
  async storageUsage(@CurrentSite() site: SiteContext) {
    return this.mediaService.storageUsage(site.id);
  }

  // ---------------------------------------------------------------------------
  // GET /admin/media/folders
  // ---------------------------------------------------------------------------
  @Get('folders')
  @Permissions('media.read')
  async listFolders(@CurrentSite() site: SiteContext) {
    return this.mediaService.listFolders(site.id);
  }

  // ---------------------------------------------------------------------------
  // POST /admin/media/folders
  // ---------------------------------------------------------------------------
  @Post('folders')
  @Permissions('media.write')
  async createFolder(@CurrentSite() site: SiteContext, @Body('name') name: string) {
    if (!name) throw new BadRequestException('Folder name is required');
    return this.mediaService.createFolder(site.id, name);
  }

  // ---------------------------------------------------------------------------
  // GET /admin/media/private/:id  — stream private files with auth check
  // ---------------------------------------------------------------------------
  @Get('private/:id')
  @Permissions('media.read')
  async streamPrivate(
    @Param('id') id: string,
    @CurrentSite() site: SiteContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { stream, mimeType, filename } = await this.mediaService.getPrivateStream(id, site.id);
    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    });
    return new StreamableFile(stream);
  }

  // ---------------------------------------------------------------------------
  // GET /admin/media/:id
  // ---------------------------------------------------------------------------
  @Get(':id')
  @Permissions('media.read')
  async findOne(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.mediaService.findOne(id, site.id);
  }

  // ---------------------------------------------------------------------------
  // PATCH /admin/media/:id
  // ---------------------------------------------------------------------------
  @Patch(':id')
  @Permissions('media.write')
  async updateMeta(
    @Param('id') id: string,
    @CurrentSite() site: SiteContext,
    @Body() body: { alt?: string; caption?: string; focalX?: number; focalY?: number },
  ) {
    return this.mediaService.updateMeta(id, site.id, body);
  }

  // ---------------------------------------------------------------------------
  // DELETE /admin/media/:id
  // ---------------------------------------------------------------------------
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions('media.write')
  async delete(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.mediaService.delete(id, site.id);
  }
}
