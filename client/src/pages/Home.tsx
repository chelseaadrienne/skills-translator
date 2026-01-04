import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

const INDUSTRIES = [
  "Teaching",
  "Food Service",
  "Healthcare",
  "Retail",
  "Construction",
  "Manufacturing",
  "Hospitality",
  "Transportation",
  "Agriculture",
  "Other",
];

const TARGET_INDUSTRIES = [
  "Tech/Software",
  "Finance",
  "Healthcare",
  "Marketing",
  "Human Resources",
  "Consulting",
  "Education",
  "Government",
  "Non-profit",
  "Entrepreneurship",
];

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();
  const [currentIndustry, setCurrentIndustry] = useState("");
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const startInterviewMutation = trpc.interview.start.useMutation();

  const handleToggleTarget = (industry: string) => {
    setSelectedTargets((prev) =>
      prev.includes(industry) ? prev.filter((i) => i !== industry) : [...prev, industry]
    );
  };

  const handleStartInterview = async () => {
    if (!currentIndustry || selectedTargets.length === 0) {
      toast.error("Please select your current industry and at least one target industry.");
      return;
    }

    setIsLoading(true);
    try {
      const result = await startInterviewMutation.mutateAsync({
        currentIndustry,
        targetIndustries: selectedTargets,
      });
      navigate(`/interview/${result.interviewId}`);
    } catch (error) {
      toast.error("Failed to start interview. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-accent" />
            <h1 className="text-2xl font-bold text-foreground">CareerBridge</h1>
          </div>
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">{user?.name}</span>
              <Button variant="outline" className="border-border hover:bg-muted">
                Sign Out
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
            >
              Login
            </Button>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Discover Your Hidden Skills
          </h2>
          <p className="text-lg text-muted-foreground mb-6">
             CareerBridge is an AI-powered career transition platform that translates your real-world experience
              into industry-specific language, uncovering transferable skills and positioning you as a competitive 
              candidate in your target field.
          </p>
        </div>

        {!isAuthenticated ? (
          <Card className="max-w-md mx-auto p-8 text-center">
            <p className="text-muted-foreground mb-6">
              Sign in to discover your hidden career potential.
            </p>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              size="lg"
            >
              Get Started
            </Button>
          </Card>
        ) : (
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Current Industry Selection */}
            <Card className="p-8 border border-border">
              <h3 className="text-xl font-semibold text-foreground mb-4">What's your current industry?</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {INDUSTRIES.map((industry) => (
                  <Button
                    key={industry}
                    onClick={() => setCurrentIndustry(industry)}
                    variant={currentIndustry === industry ? "default" : "outline"}
                    className={
                      currentIndustry === industry
                        ? "bg-accent hover:bg-accent/90 text-accent-foreground"
                        : "border-border hover:bg-muted"
                    }
                  >
                    {industry}
                  </Button>
                ))}
              </div>
            </Card>

            {/* Target Industries Selection */}
            {currentIndustry && (
              <Card className="p-8 border border-border">
                <h3 className="text-xl font-semibold text-foreground mb-4">
                  Which industries interest you? (Select at least one)
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {TARGET_INDUSTRIES.map((industry) => (
                    <Button
                      key={industry}
                      onClick={() => handleToggleTarget(industry)}
                      variant={selectedTargets.includes(industry) ? "default" : "outline"}
                      className={
                        selectedTargets.includes(industry)
                          ? "bg-accent hover:bg-accent/90 text-accent-foreground"
                          : "border-border hover:bg-muted"
                      }
                    >
                      {industry}
                    </Button>
                  ))}
                </div>
              </Card>
            )}

            {/* Start Button */}
            {currentIndustry && selectedTargets.length > 0 && (
              <div className="flex justify-center">
                <Button
                  onClick={handleStartInterview}
                  disabled={isLoading || startInterviewMutation.isPending}
                  size="lg"
                  className="bg-accent hover:bg-accent/90 text-accent-foreground px-8"
                >
                  {isLoading || startInterviewMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Starting Interview...
                    </>
                  ) : (
                    <>
                      Start Interview
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Features Section */}
        <div className="mt-20 grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <Card className="p-6 border border-border">
            <h4 className="font-semibold text-foreground mb-2">Conversational Interview</h4>
            <p className="text-sm text-muted-foreground">
              Natural dialogue about your work experience to understand your true skills.
            </p>
          </Card>
          <Card className="p-6 border border-border">
            <h4 className="font-semibold text-foreground mb-2">Industry Translation</h4>
            <p className="text-sm text-muted-foreground">
              Convert your experience into target industry language.
            </p>
          </Card>
          <Card className="p-6 border border-border">
            <h4 className="font-semibold text-foreground mb-2">Export & Share</h4>
            <p className="text-sm text-muted-foreground">
              Download your translated skills in resume-friendly formats for job applications.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
