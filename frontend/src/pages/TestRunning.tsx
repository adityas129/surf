import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const TestRunning = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  
  const estimatedTime = location.state?.estimatedTime || 42;
  const remainingMinutes = Math.max(0, Math.round(estimatedTime * (1 - progress / 100)));

  useEffect(() => {
    // Simulate progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsComplete(true);
          return 100;
        }
        // Faster simulation for demo
        return prev + Math.random() * 3;
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-lg text-center space-y-8">
        {/* Icon */}
        <div className="flex justify-center">
          {isComplete ? (
            <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-success" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
            </div>
          )}
        </div>

        {/* Title */}
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {isComplete ? "Test Complete" : "Running Validation Test"}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isComplete 
              ? "Your pre-deployment validation has finished successfully."
              : "Simulating user workflows across device configurations and networks..."
            }
          </p>
        </div>

        {/* Progress */}
        <div className="space-y-3">
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {Math.round(progress)}% complete
            </span>
            {!isComplete && (
              <span className="text-muted-foreground">
                ~{remainingMinutes} minutes remaining
              </span>
            )}
          </div>
        </div>

        {/* Stats during run */}
        {!isComplete && (
          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="p-4 bg-accent/50 rounded-lg">
              <div className="text-lg font-semibold text-primary">
                {Math.round(progress * 4.1)}
              </div>
              <div className="text-xs text-muted-foreground">Flows Tested</div>
            </div>
            <div className="p-4 bg-accent/50 rounded-lg">
              <div className="text-lg font-semibold text-success">
                {Math.round(progress * 4)}
              </div>
              <div className="text-xs text-muted-foreground">Passed</div>
            </div>
            <div className="p-4 bg-accent/50 rounded-lg">
              <div className="text-lg font-semibold text-destructive">
                {Math.round(progress * 0.1)}
              </div>
              <div className="text-xs text-muted-foreground">Issues</div>
            </div>
          </div>
        )}

        {/* Actions */}
        {isComplete && (
          <div className="flex justify-center gap-3 pt-4">
            <Button variant="outline" onClick={() => navigate("/")}>
              Back to Dashboard
            </Button>
            <Button onClick={() => navigate("/")}>
              View Results
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestRunning;
