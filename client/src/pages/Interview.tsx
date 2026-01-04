import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import ChatInterface from "@/components/ChatInterface";
import SkillsDashboard from "@/components/SkillsDashboard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Download, CheckCircle2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export default function Interview() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState("chat");

  // Fetch interview data
  const { data: interviewData, isLoading: isLoadingData } = trpc.interview.getInterviewData.useQuery(
    { interviewId: parseInt(id || "0") },
    { enabled: !!id && isAuthenticated }
  );

  // Mutations
  const sendMessageMutation = trpc.interview.sendMessage.useMutation();
  const completeInterviewMutation = trpc.interview.complete.useMutation();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <p className="text-muted-foreground mb-4">Please log in to continue.</p>
          <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">Sign In</Button>
        </Card>
      </div>
    );
  }

  if (isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading interview...</p>
        </div>
      </div>
    );
  }

  if (!interviewData?.interview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <p className="text-muted-foreground mb-4">Interview not found.</p>
          <Button onClick={() => navigate("/")} className="bg-accent hover:bg-accent/90 text-accent-foreground">
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  const interview = interviewData.interview;
  const messages = interviewData.messages || [];
  const skills = interviewData.skills || [];
  const targetIndustries = JSON.parse(interview.targetIndustries);
  const isCompleted = interview.status === "completed";

  const handleSendMessage = async (message: string) => {
    try {
      await sendMessageMutation.mutateAsync({
        interviewId: interview.id,
        userMessage: message,
      });
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
    }
  };

  const handleCompleteInterview = async () => {
    try {
      await completeInterviewMutation.mutateAsync({
        interviewId: interview.id,
      });
      toast.success("Interview completed! Your skills have been translated.");
      setActiveTab("skills");
    } catch (error) {
      toast.error("Failed to complete interview. Please try again.");
    }
  };

  const handleExport = () => {
    toast.info("Export feature coming soon!");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-6 h-screen flex flex-col">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Skills Interview</h1>
              <p className="text-muted-foreground mt-1">
                {interview.currentIndustry} to {targetIndustries.join(", ")}
              </p>
            </div>
            <div className="flex gap-2">
              {isCompleted && (
                <div className="flex gap-2">
                  <Button
                    onClick={handleExport}
                    variant="outline"
                    className="border-border hover:bg-muted"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                  <div className="flex items-center gap-2 px-4 py-2 bg-accent/10 rounded-lg">
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                    <span className="text-sm font-medium text-accent">Completed</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2 bg-muted mb-4">
            <TabsTrigger value="chat" className="data-[state=active]:bg-accent">
              <MessageCircle className="w-4 h-4 mr-2" />
              Interview
            </TabsTrigger>
            <TabsTrigger value="skills" className="data-[state=active]:bg-accent">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Skills
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="flex-1 flex flex-col border border-border rounded-lg overflow-hidden">
            <ChatInterface
              messages={messages.map((m) => ({
                ...m,
                createdAt: new Date(m.createdAt),
              }))}
              isLoading={sendMessageMutation.isPending}
              onSendMessage={handleSendMessage}
            />

            {!isCompleted && messages.length >= 4 && (
              <div className="border-t border-border p-4 bg-muted/50">
                <Button
                  onClick={handleCompleteInterview}
                  disabled={completeInterviewMutation.isPending}
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                >
                  {completeInterviewMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing Skills...</span>
                    </div>
                  ) : (
                    <span>Complete Interview & Translate Skills</span>
                  )}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="skills" className="flex-1 overflow-y-auto">
            {skills.length > 0 ? (
              <SkillsDashboard
                skills={skills.map((skill) => ({
                  ...skill,
                  description: skill.description || "",
                  translations: [],
                }))}
                currentIndustry={interview.currentIndustry}
                targetIndustries={targetIndustries}
              />
            ) : (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  No skills extracted yet. Continue the conversation to identify your skills.
                </p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
