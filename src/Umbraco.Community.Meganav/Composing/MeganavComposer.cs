using Microsoft.Extensions.DependencyInjection;
using Umbraco.Community.Meganav.PublishedContent;
using Umbraco.Community.Meganav.ValueReferences;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

namespace Umbraco.Community.Meganav.Composing
{
    public class MeganavComposer : IComposer
    {
        public void Compose(IUmbracoBuilder builder)
        {
            builder.Services.AddTransient<PublishedElementFactory>();

            builder.DataValueReferenceFactories().Append<MeganavValueReferenceFactory>();
        }
    }
}