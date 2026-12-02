import { Body, Controller, Get, UseGuards, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth.guard';
import { TopicService } from './topic.service';
import { TopicCreateRequestDto } from './dto/topic-request.dto';

@ApiTags('Topics')
@ApiCookieAuth()
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class TopicsController {
  constructor(private readonly topics: TopicService) {}

  @Get('/topics')
  @ApiOperation({ summary: 'List active topics available to users' })
  topicsList() {
    return this.topics.listActive();
  }
}
