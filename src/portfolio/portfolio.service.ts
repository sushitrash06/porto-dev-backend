import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { TemplatesService } from 'src/templates/templates.service';
import { TemplateCategory } from '@prisma/client';

@Injectable()
export class PortfolioService {
    constructor(
        private prisma: PrismaService,
        private templatesService: TemplatesService,
    ) { }

    async getPublicPortfolio(userId: string, requestedType?: string) {
        const type = requestedType?.toLowerCase();

        if (type === 'business') {
            return this.getPublicBusinessPortfolio(userId);
        }

        if (type === 'personal') {
            return this.getPublicPersonalPortfolio(userId);
        }

        // Automatic mode: First try personal profile
        const personalProfile = await this.prisma.profile.findFirst({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                template: true,
            },
        });

        if (personalProfile) {
            return this.resolvePersonalPortfolio(userId, personalProfile);
        }

        // Fallback: If no personal profile, check if user has an active business profile
        const businessProfile = await (this.prisma as any).businessProfile.findFirst({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                template: true,
                services: {
                    where: { isPublic: true },
                    orderBy: { createdAt: 'desc' },
                },
                projects: {
                    where: { isPublic: true },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (businessProfile) {
            return this.resolveBusinessPortfolio(businessProfile);
        }

        throw new NotFoundException('Portfolio not found');
    }

    private async getPublicPersonalPortfolio(userId: string) {
        const profile = await this.prisma.profile.findFirst({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                template: true,
            },
        });

        if (!profile) {
            throw new NotFoundException('Personal portfolio not found');
        }

        return this.resolvePersonalPortfolio(userId, profile);
    }

    private async getPublicBusinessPortfolio(userId: string) {
        const businessProfile = await (this.prisma as any).businessProfile.findFirst({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                template: true,
                services: {
                    where: { isPublic: true },
                    orderBy: { createdAt: 'desc' },
                },
                projects: {
                    where: { isPublic: true },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!businessProfile) {
            throw new NotFoundException('Business portfolio not found');
        }

        return this.resolveBusinessPortfolio(businessProfile);
    }

    private async resolvePersonalPortfolio(userId: string, profile: any) {
        let baseLayoutConfig = profile.template?.layoutConfig;

        if (!baseLayoutConfig) {
            const defaultTemplate = await this.prisma.template.findFirst({
                where: { isDefault: true, isPublished: true },
            });
            baseLayoutConfig = defaultTemplate?.layoutConfig;
        }

        const layout = this.templatesService.resolveLayout(
            baseLayoutConfig,
            profile.userCustomConfig,
        );

        const experiences = await this.prisma.experience.findMany({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                projects: {
                    where: {
                        isPublic: true,
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
            },
            orderBy: {
                startDate: 'desc',
            },
        });

        const projects = await this.prisma.project.findMany({
            where: {
                userId,
                isPublic: true,
            },
            include: {
                experience: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return {
            type: 'PERSONAL',
            profile,
            experiences,
            projects,
            layout,
        };
    }

    private async resolveBusinessPortfolio(businessProfile: any) {
        let baseLayoutConfig = businessProfile.template?.layoutConfig;
        if (!baseLayoutConfig) {
            const defaultTemplate =
                (await this.prisma.template.findFirst({
                    where: {
                        isDefault: true,
                        isPublished: true,
                        category: TemplateCategory.BUSINESS,
                    },
                })) ||
                (await this.prisma.template.findFirst({
                    where: { isDefault: true, isPublished: true },
                }));
            baseLayoutConfig = defaultTemplate?.layoutConfig;
        }

        const layout = this.templatesService.resolveLayout(
            baseLayoutConfig,
            businessProfile.userCustomConfig,
            TemplateCategory.BUSINESS,
        );

        // Adapt business properties so existing renderer blocks (Hero, Projects, Services) work out of the box
        const profileAdapter = {
            id: businessProfile.id,
            userId: businessProfile.userId,
            fullName: businessProfile.businessName,
            headline: businessProfile.description || 'Professional Studio & Agency',
            bio: businessProfile.description,
            profileImage: businessProfile.logo,
            bannerImage: businessProfile.bannerImage,
            contactEmail: businessProfile.contactEmail,
            phoneNumber: businessProfile.phoneNumber,
            location: businessProfile.location,
            website: businessProfile.website,
            skills: [],
            services: businessProfile.services?.map((s: any) => s.name) || [],
            isPublic: businessProfile.isPublic,
            templateId: businessProfile.templateId,
            userCustomConfig: businessProfile.userCustomConfig,
            createdAt: businessProfile.createdAt,
            updatedAt: businessProfile.updatedAt,
        };

        const projectsAdapter = (businessProfile.projects || []).map((p: any) => ({
            id: p.id,
            userId: businessProfile.userId,
            title: p.title,
            description: p.description,
            thumbnail: p.thumbnail,
            images: p.images || [],
            techStacks: p.services || [],
            projectUrl: p.projectUrl,
            githubUrl: null,
            role: p.clientName ? `Client: ${p.clientName}` : null,
            type: p.type,
            isPublic: p.isPublic,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
        }));

        return {
            type: 'BUSINESS',
            profile: profileAdapter,
            businessProfile,
            businessServices: businessProfile.services || [],
            businessProjects: businessProfile.projects || [],
            experiences: [],
            projects: projectsAdapter,
            layout,
        };
    }
}