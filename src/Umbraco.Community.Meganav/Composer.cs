using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Community.Meganav.PublishedContent;
using Umbraco.Community.Meganav.ValueReferences;

namespace Umbraco.Community.Meganav;

public class Composer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        builder.Services.AddTransient<PublishedElementFactory>();

        builder.DataValueReferenceFactories().Append<MeganavValueReferenceFactory>();
    }
}
