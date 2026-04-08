import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { BookCreationJobService } from './book-creation-job.service';
import type { BookCreationJobInput } from './book-creation-job.types';

@Controller('book-creation-jobs')
export class BookCreationController {
  constructor(
    private readonly bookCreationJobService: BookCreationJobService,
  ) {}

  @Post()
  createJob(
    @Body() body: BookCreationJobInput,
    @Headers('authorization') authorization?: string,
    @Headers('x-guest-session-token') guestSessionToken?: string,
  ) {
    return this.bookCreationJobService.createJob(body, {
      authorization,
      guestSessionToken,
    });
  }

  @Get()
  async listJobs() {
    return {
      items: await this.bookCreationJobService.listJobs(),
    };
  }

  @Get(':jobId')
  getJob(@Param('jobId') jobId: string) {
    return this.bookCreationJobService.getJob(jobId);
  }
}
