import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { BookOpen, TrendingUp } from "lucide-react";

interface Skill {
  id: number;
  skillName: string;
  category: string;
  description: string;
  confidence: number;
}

interface SkillTranslation {
  id: number;
  targetIndustry: string;
  translatedSkill: string;
  translatedDescription: string;
  relevanceScore: number;
  exampleApplication: string;
}

interface SkillWithTranslations extends Skill {
  translations: SkillTranslation[];
}

interface SkillsDashboardProps {
  skills: SkillWithTranslations[];
  currentIndustry: string;
  targetIndustries: string[];
}

export default function SkillsDashboard({
  skills,
  currentIndustry,
  targetIndustries,
}: SkillsDashboardProps) {
  // Group skills by category
  const skillsByCategory = skills.reduce(
    (acc, skill) => {
      if (!acc[skill.category]) {
        acc[skill.category] = [];
      }
      acc[skill.category].push(skill);
      return acc;
    },
    {} as Record<string, SkillWithTranslations[]>
  );

  // Group translations by industry
  const translationsByIndustry = targetIndustries.reduce(
    (acc, industry) => {
      acc[industry] = skills.flatMap((skill) =>
        skill.translations
          .filter((t) => t.targetIndustry === industry)
          .map((t) => ({ ...t, originalSkill: skill.skillName }))
      );
      return acc;
    },
    {} as Record<string, any[]>
  );

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold text-foreground">Your Skills Profile</h2>
        <p className="text-muted-foreground">
          Skills identified from your {currentIndustry} experience and their translations across industries.
        </p>
      </div>

      <Tabs defaultValue="by-category" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-muted">
          <TabsTrigger value="by-category" className="data-[state=active]:bg-accent">
            <BookOpen className="w-4 h-4 mr-2" />
            By Category
          </TabsTrigger>
          <TabsTrigger value="by-industry" className="data-[state=active]:bg-accent">
            <TrendingUp className="w-4 h-4 mr-2" />
            By Industry
          </TabsTrigger>
        </TabsList>

        {/* By Category View */}
        <TabsContent value="by-category" className="space-y-6 mt-6">
          {Object.entries(skillsByCategory).map(([category, categorySkills]) => (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-semibold text-foreground">{category}</h3>
                <Badge variant="secondary" className="bg-muted text-muted-foreground">
                  {categorySkills.length}
                </Badge>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {categorySkills.map((skill) => (
                  <Card key={skill.id} className="p-4 border border-border hover:border-accent/50 transition-colors">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-foreground">{skill.skillName}</h4>
                        <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20">
                          {skill.confidence}%
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground">{skill.description}</p>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Confidence</span>
                          <span>{skill.confidence}%</span>
                        </div>
                        <Progress value={skill.confidence} className="h-1.5" />
                      </div>

                      {skill.translations.length > 0 && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-xs font-medium text-muted-foreground mb-2">Translations:</p>
                          <div className="flex flex-wrap gap-2">
                            {skill.translations.slice(0, 2).map((t) => (
                              <Badge key={t.id} variant="secondary" className="text-xs">
                                {t.targetIndustry}: {t.translatedSkill}
                              </Badge>
                            ))}
                            {skill.translations.length > 2 && (
                              <Badge variant="secondary" className="text-xs">
                                +{skill.translations.length - 2} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </TabsContent>

        {/* By Industry View */}
        <TabsContent value="by-industry" className="space-y-6 mt-6">
          {targetIndustries.map((industry) => {
            const industryTranslations = translationsByIndustry[industry] || [];
            return (
              <div key={industry} className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-semibold text-foreground">{industry}</h3>
                  <Badge variant="secondary" className="bg-muted text-muted-foreground">
                    {industryTranslations.length}
                  </Badge>
                </div>

                <div className="grid gap-4">
                    {industryTranslations.map((translation) => (
                    <Card
                      key={translation.id}
                      className="p-4 border border-border hover:border-accent/50 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">From: {translation.originalSkill}</p>
                            <h4 className="font-semibold text-foreground text-lg">{translation.translatedSkill}</h4>
                          </div>
                          <Badge
                            variant="outline"
                            className="bg-accent/10 text-accent border-accent/20 whitespace-nowrap"
                          >
                            {translation.relevanceScore}% relevant
                          </Badge>
                        </div>

                        <p className="text-sm text-muted-foreground">{translation.translatedDescription}</p>

                        <div className="bg-muted/50 rounded-lg p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">Example Application:</p>
                          <p className="text-sm text-foreground">{translation.exampleApplication}</p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Relevance</span>
                            <span>{translation.relevanceScore}%</span>
                          </div>
                          <Progress value={translation.relevanceScore} className="h-1.5" />
                        </div>
                      </div>
                    </Card>
                  ))}

                  {industryTranslations.length === 0 && (
                    <Card className="p-8 text-center border border-dashed border-border">
                      <p className="text-muted-foreground">No translations available for {industry} yet.</p>
                    </Card>
                  )}
                </div>
              </div>
            );
          })}
        </TabsContent>
      </Tabs>
    </div>
  );
}
