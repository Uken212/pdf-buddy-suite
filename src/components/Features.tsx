import { forwardRef } from "react";
import { Shield, Zap, Cloud, Lock, Globe, Heart } from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "100% Secure",
    description: "Your files are processed locally in your browser. We never store or access your documents.",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Powerful processing ensures your PDFs are ready in seconds, not minutes.",
  },
  {
    icon: Cloud,
    title: "No Installation",
    description: "Works directly in your browser. No downloads, no plugins, no hassle.",
  },
  {
    icon: Lock,
    title: "Privacy First",
    description: "Files are automatically deleted after processing. Your privacy is our priority.",
  },
  {
    icon: Globe,
    title: "Works Everywhere",
    description: "Compatible with all modern browsers on desktop, tablet, and mobile devices.",
  },
  {
    icon: Heart,
    title: "Completely Free",
    description: "All our essential tools are free to use with no hidden fees or limitations.",
  },
];

const Features = forwardRef<HTMLElement>((_, ref) => {
  return (
    <section ref={ref} id="optimize" className="py-20 md:py-28 bg-muted/30 scroll-mt-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 bg-accent/20 text-accent-foreground rounded-full text-sm font-medium mb-4">
            Why Choose Us
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Built for Speed, Privacy & Ease
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            We've designed One Page Tools to be the simplest, fastest, and most secure way to work with PDFs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div 
              key={feature.title}
              className="group p-8 rounded-2xl bg-card border border-border/50 hover:border-primary/30 transition-all duration-300 animate-fade-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-xl text-foreground mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

Features.displayName = "Features";

export default Features;
